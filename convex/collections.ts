import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

function randomSlug(length = 8): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

/** List all public collections published by the signed-in user. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("collections")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
  },
});

/** Publish a tag as a read-only public collection (idempotent per owner + tag). */
export const publish = mutation({
  args: {
    tag: v.string(),
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const cleanTag = args.tag.trim().toLowerCase().replace(/^#/, "");
    if (!cleanTag) throw new Error("Tag is required");

    const existing = await ctx.db
      .query("collections")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
    const match = existing.find((c) => c.tag === cleanTag);
    if (match) {
      if (args.title && args.title.trim() && args.title.trim() !== match.title) {
        await ctx.db.patch(match._id, { title: args.title.trim() });
      }
      return { id: match._id, slug: match.slug };
    }

    let slug = randomSlug(8);
    while (
      await ctx.db
        .query("collections")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique()
    ) {
      slug = randomSlug(8);
    }

    const title = args.title?.trim() || `#${cleanTag}`;
    const id = await ctx.db.insert("collections", {
      ownerId: userId,
      slug,
      tag: cleanTag,
      title,
      createdAt: Date.now(),
    });
    return { id, slug };
  },
});

/** Unpublish (delete) a public collection belonging to the signed-in user. */
export const unpublish = mutation({
  args: { id: v.id("collections") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const col = await ctx.db.get(args.id);
    if (!col || col.ownerId !== userId) throw new Error("Collection not found");
    await ctx.db.delete(col._id);
  },
});

/** Public read-only query returning a published collection and its matching items. */
export const getPublic = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const col = await ctx.db
      .query("collections")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.trim()))
      .unique();
    if (!col) return null;

    const now = Date.now();
    const docs = await ctx.db
      .query("items")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", col.ownerId))
      .order("desc")
      .collect();

    const matching = docs.filter(
      (item) =>
        !item.trashedAt &&
        !item.archived &&
        !(item.snoozedUntil !== undefined && item.snoozedUntil > now) &&
        item.tags.includes(col.tag),
    );

    const items = await Promise.all(
      matching.map(async (doc) => ({
        id: doc._id,
        type: doc.type,
        text: doc.text,
        url: doc.url,
        title: doc.title,
        description: doc.description,
        siteName: doc.siteName,
        thumbnailUrl: doc.thumbnailUrl,
        faviconUrl: doc.faviconUrl,
        imageUrl: doc.imageStorageId
          ? ((await ctx.storage.getUrl(doc.imageStorageId)) ?? undefined)
          : undefined,
        tags: doc.tags,
        pinned: doc.pinned,
        status: doc.status,
        createdAt: doc.createdAt,
      })),
    );

    return {
      slug: col.slug,
      tag: col.tag,
      title: col.title,
      createdAt: col.createdAt,
      items,
    };
  },
});
