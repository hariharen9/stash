import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { isOwnerUser } from "./users";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function makeSearchText(parts: {
  text?: string;
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  tags?: string[];
}): string {
  return [
    parts.text ?? "",
    parts.title ?? "",
    parts.description ?? "",
    parts.url ?? "",
    parts.siteName ?? "",
    (parts.tags ?? []).join(" "),
  ]
    .filter(Boolean)
    .join(" ");
}

async function requireOwner(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  return userId;
}

async function requireOwnedItem(
  ctx: MutationCtx,
  userId: Id<"users">,
  id: Id<"items">,
): Promise<Doc<"items">> {
  const item = await ctx.db.get(id);
  if (!item || item.ownerId !== userId) {
    throw new Error("Item not found");
  }
  return item;
}

async function hydrateItems(ctx: QueryCtx, docs: Doc<"items">[]) {
  return Promise.all(
    docs.map(async (doc) => ({
      ...doc,
      imageUrl: doc.imageStorageId
        ? ((await ctx.storage.getUrl(doc.imageStorageId)) ?? undefined)
        : undefined,
    })),
  );
}

/** List all items belonging to the authenticated owner, newest first. */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const docs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();
    return hydrateItems(ctx, docs);
  },
});

/** Search items using the Convex full-text search index on searchText. */
export const search = query({
  args: {
    query: v.string(),
    type: v.optional(
      v.union(v.literal("text"), v.literal("link"), v.literal("image")),
    ),
    archived: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const qStr = args.query.trim();
    if (!qStr) return [];

    const docs = await ctx.db
      .query("items")
      .withSearchIndex("search_items", (q) => {
        let builder = q.search("searchText", qStr).eq("ownerId", userId);
        if (args.type !== undefined) builder = builder.eq("type", args.type);
        if (args.archived !== undefined) {
          builder = builder.eq("archived", args.archived);
        }
        return builder;
      })
      .take(100);

    return hydrateItems(ctx, docs);
  },
});

/** Create a new item (or bump an existing duplicate link to the top). */
export const create = mutation({
  args: {
    type: v.union(v.literal("text"), v.literal("link"), v.literal("image")),
    text: v.string(),
    url: v.optional(v.string()),
    title: v.optional(v.string()),
    siteName: v.optional(v.string()),
    tags: v.array(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    imageWidth: v.optional(v.number()),
    imageHeight: v.optional(v.number()),
    imageBytes: v.optional(v.number()),
    createdAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    if (args.type === "image" || args.imageStorageId !== undefined) {
      if (!(await isOwnerUser(ctx, userId))) {
        throw new Error("Image uploads are only enabled for the instance owner");
      }
    }
    const now = args.createdAt ?? Date.now();

    if (args.type === "link" && args.url) {
      const existing = await ctx.db
        .query("items")
        .withIndex("by_owner_url", (q) =>
          q.eq("ownerId", userId).eq("url", args.url),
        )
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          createdAt: now,
          updatedAt: Date.now(),
          archived: false,
          trashedAt: undefined,
        });
        return { id: existing._id, duplicate: true };
      }
    }

    const searchText = makeSearchText({
      text: args.text,
      title: args.title,
      url: args.url,
      siteName: args.siteName,
      tags: args.tags,
    });

    const id = await ctx.db.insert("items", {
      ownerId: userId,
      type: args.type,
      text: args.text,
      url: args.url,
      title: args.title,
      siteName: args.siteName,
      imageStorageId: args.imageStorageId,
      imageWidth: args.imageWidth,
      imageHeight: args.imageHeight,
      imageBytes: args.imageBytes,
      tags: args.tags,
      pinned: false,
      archived: false,
      read: false,
      loading: args.type === "link",
      searchText,
      createdAt: now,
      updatedAt: now,
    });

    if (args.type === "link" && args.url) {
      await ctx.scheduler.runAfter(0, internal.metadata.fetchLinkMetadata, {
        itemId: id,
        url: args.url,
      });
    }

    return { id, duplicate: false };
  },
});

/** Update an item's title, text, or tags and refresh searchText. */
export const update = mutation({
  args: {
    id: v.id("items"),
    title: v.optional(v.string()),
    text: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);

    const nextTitle = args.title !== undefined ? args.title : item.title;
    const nextText = args.text !== undefined ? args.text : item.text;
    const nextTags = args.tags !== undefined ? args.tags : item.tags;

    await ctx.db.patch(item._id, {
      title: nextTitle,
      text: nextText,
      tags: nextTags,
      searchText: makeSearchText({
        text: nextText,
        title: nextTitle,
        description: item.description,
        url: item.url,
        siteName: item.siteName,
        tags: nextTags,
      }),
      updatedAt: Date.now(),
    });
  },
});

/** Set or toggle an item's read state. */
export const setRead = mutation({
  args: { id: v.id("items"), read: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, { read: args.read, updatedAt: Date.now() });
  },
});

/** Set or toggle an item's pinned state. */
export const setPinned = mutation({
  args: { id: v.id("items"), pinned: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      pinned: args.pinned,
      updatedAt: Date.now(),
    });
  },
});

/** Set or toggle an item's archived state. */
export const setArchived = mutation({
  args: { id: v.id("items"), archived: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      archived: args.archived,
      updatedAt: Date.now(),
    });
  },
});

/** Set or clear an item's workflow status (shortlisted, contacted, visited, ruled_out). */
export const setStatus = mutation({
  args: {
    id: v.id("items"),
    status: v.optional(
      v.union(
        v.literal("shortlisted"),
        v.literal("contacted"),
        v.literal("visited"),
        v.literal("ruled_out"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      status: args.status,
      updatedAt: Date.now(),
    });
  },
});

/** Snooze an item until a future timestamp, or clear its snooze. */
export const setSnooze = mutation({
  args: { id: v.id("items"), snoozedUntil: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      snoozedUntil: args.snoozedUntil,
      updatedAt: Date.now(),
    });
  },
});

/** Rename a tag or merge it into an existing tag across all owned items. */
export const renameTag = mutation({
  args: { fromTag: v.string(), toTag: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const from = args.fromTag.trim().toLowerCase().replace(/^#/, "");
    const to = args.toTag.trim().toLowerCase().replace(/^#/, "");
    if (!from || !to || from === to) return { updated: 0 };

    const docs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();

    const now = Date.now();
    let updated = 0;
    for (const item of docs) {
      if (!item.tags.includes(from)) continue;
      const nextTags = [
        ...new Set(item.tags.map((t) => (t === from ? to : t))),
      ];
      await ctx.db.patch(item._id, {
        tags: nextTags,
        searchText: makeSearchText({
          text: item.text,
          title: item.title,
          description: item.description,
          url: item.url,
          siteName: item.siteName,
          tags: nextTags,
        }),
        updatedAt: now,
      });
      updated++;
    }
    return { updated };
  },
});

/** Remove a tag from all owned items. */
export const deleteTag = mutation({
  args: { tag: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const target = args.tag.trim().toLowerCase().replace(/^#/, "");
    if (!target) return { updated: 0 };

    const docs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();

    const now = Date.now();
    let updated = 0;
    for (const item of docs) {
      if (!item.tags.includes(target)) continue;
      const nextTags = item.tags.filter((t) => t !== target);
      await ctx.db.patch(item._id, {
        tags: nextTags,
        searchText: makeSearchText({
          text: item.text,
          title: item.title,
          description: item.description,
          url: item.url,
          siteName: item.siteName,
          tags: nextTags,
        }),
        updatedAt: now,
      });
      updated++;
    }
    return { updated };
  },
});

/** Bulk import links and notes (used by the Bookmark/CSV/JSON importer). */
export const bulkImport = mutation({
  args: {
    items: v.array(
      v.object({
        type: v.union(v.literal("text"), v.literal("link")),
        text: v.string(),
        url: v.optional(v.string()),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        siteName: v.optional(v.string()),
        tags: v.array(v.string()),
        pinned: v.optional(v.boolean()),
        archived: v.optional(v.boolean()),
        read: v.optional(v.boolean()),
        createdAt: v.optional(v.number()),
      }),
    ),
    skipDuplicates: v.optional(v.boolean()),
    enrichMissingMetadata: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const now = Date.now();
    const skipDupes = args.skipDuplicates ?? true;
    const enrich = args.enrichMissingMetadata ?? false;

    const existingDocs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();
    const existingUrls = new Set(
      existingDocs.map((d) => d.url).filter((u): u is string => Boolean(u)),
    );

    let imported = 0;
    let skipped = 0;

    for (const entry of args.items) {
      if (entry.type === "link" && entry.url) {
        if (existingUrls.has(entry.url)) {
          if (skipDupes) {
            skipped++;
            continue;
          }
        }
        existingUrls.add(entry.url);
      }

      const createdAt = entry.createdAt ?? now;
      const cleanTags = [
        ...new Set(
          entry.tags
            .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
            .filter(Boolean),
        ),
      ];
      const searchText = makeSearchText({
        text: entry.text,
        title: entry.title,
        description: entry.description,
        url: entry.url,
        siteName: entry.siteName,
        tags: cleanTags,
      });

      const needsMeta =
        enrich && entry.type === "link" && Boolean(entry.url) && !entry.title;

      const id = await ctx.db.insert("items", {
        ownerId: userId,
        type: entry.type,
        text: entry.text,
        url: entry.url,
        title: entry.title,
        description: entry.description,
        siteName: entry.siteName,
        tags: cleanTags,
        pinned: entry.pinned ?? false,
        archived: entry.archived ?? false,
        read: entry.read ?? true,
        loading: needsMeta,
        searchText,
        createdAt,
        updatedAt: now,
      });

      if (needsMeta && entry.url) {
        await ctx.scheduler.runAfter(
          imported * 250,
          internal.metadata.fetchLinkMetadata,
          { itemId: id, url: entry.url },
        );
      }

      imported++;
    }

    return { imported, skipped };
  },
});

/** Move an item to Trash (sets trashedAt). */
export const trash = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    const now = Date.now();
    await ctx.db.patch(item._id, { trashedAt: now, updatedAt: now });
  },
});

/** Restore an item from Trash (clears trashedAt). */
export const restore = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      trashedAt: undefined,
      updatedAt: Date.now(),
    });
  },
});

/** Permanently delete a single item and any attached storage blob. */
export const purge = mutation({
  args: { id: v.id("items") },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const item = await requireOwnedItem(ctx, userId, args.id);
    if (item.imageStorageId) {
      await ctx.storage.delete(item.imageStorageId);
    }
    await ctx.db.delete(item._id);
  },
});

/** Permanently delete all trashed items for the current owner. */
export const emptyTrash = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireOwner(ctx);
    const docs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();

    for (const item of docs) {
      if (item.trashedAt !== undefined) {
        if (item.imageStorageId) {
          await ctx.storage.delete(item.imageStorageId);
        }
        await ctx.db.delete(item._id);
      }
    }
  },
});

/** Apply a bulk action (pin, archive, trash, or addTag) to multiple owned items. */
export const bulkUpdate = mutation({
  args: {
    ids: v.array(v.id("items")),
    action: v.union(
      v.literal("pin"),
      v.literal("archive"),
      v.literal("trash"),
      v.literal("addTag"),
    ),
    tag: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireOwner(ctx);
    const now = Date.now();
    const cleanTag = args.tag?.trim().toLowerCase().replace(/^#/, "");

    for (const id of args.ids) {
      const item = await requireOwnedItem(ctx, userId, id);
      if (args.action === "pin") {
        await ctx.db.patch(id, { pinned: true, updatedAt: now });
      } else if (args.action === "archive") {
        await ctx.db.patch(id, { archived: true, updatedAt: now });
      } else if (args.action === "trash") {
        await ctx.db.patch(id, { trashedAt: now, updatedAt: now });
      } else if (args.action === "addTag" && cleanTag) {
        if (!item.tags.includes(cleanTag)) {
          const nextTags = [...item.tags, cleanTag];
          await ctx.db.patch(id, {
            tags: nextTags,
            searchText: makeSearchText({
              text: item.text,
              title: item.title,
              description: item.description,
              url: item.url,
              siteName: item.siteName,
              tags: nextTags,
            }),
            updatedAt: now,
          });
        }
      }
    }
  },
});

/** Internal mutation called by metadata.fetchLinkMetadata to store fetched metadata. */
export const applyMetadata = internalMutation({
  args: {
    itemId: v.id("items"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    siteName: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    faviconUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const item = await ctx.db.get(args.itemId);
    if (!item) return;

    const nextTitle = args.title || item.title;
    const nextSite = args.siteName || item.siteName;

    await ctx.db.patch(item._id, {
      title: nextTitle,
      description: args.description,
      siteName: nextSite,
      thumbnailUrl: args.thumbnailUrl,
      faviconUrl: args.faviconUrl,
      loading: false,
      searchText: makeSearchText({
        text: item.text,
        title: nextTitle,
        description: args.description,
        url: item.url,
        siteName: nextSite,
        tags: item.tags,
      }),
      updatedAt: Date.now(),
    });
  },
});

/** Internal mutation scheduled daily to purge items trashed more than 30 days ago. */
export const purgeExpiredTrash = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - THIRTY_DAYS_MS;
    const expired = await ctx.db
      .query("items")
      .withIndex("by_trashed", (q) => q.gt("trashedAt", 0).lt("trashedAt", cutoff))
      .collect();

    for (const item of expired) {
      if (item.imageStorageId) {
        await ctx.storage.delete(item.imageStorageId);
      }
      await ctx.db.delete(item._id);
    }
  },
});
