import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  action,
  internalMutation,
  mutation,
  type MutationCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const HOUR = 3_600_000;

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
  <rect width="800" height="480" fill="#74c0fc"/>
  <circle cx="610" cy="140" r="76" fill="#ffd93d" stroke="#161616" stroke-width="10"/>
  <path d="M0 480 L230 210 L400 360 L540 250 L800 480 Z" fill="#8ce99a" stroke="#161616" stroke-width="10" stroke-linejoin="round"/>
  <rect x="36" y="36" width="210" height="54" rx="12" fill="#fffdf6" stroke="#161616" stroke-width="6"/>
  <text x="141" y="71" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="24" fill="#161616">STASH SAMPLE</text>
</svg>`;

async function deleteSeedItemsForOwner(
  ctx: MutationCtx,
  ownerId: Id<"users">,
): Promise<number> {
  const existing = await ctx.db
    .query("items")
    .withIndex("by_owner_seed", (q) =>
      q.eq("ownerId", ownerId).eq("isSeed", true),
    )
    .collect();

  for (const item of existing) {
    if (item.imageStorageId) {
      await ctx.storage.delete(item.imageStorageId);
    }
    await ctx.db.delete(item._id);
  }
  return existing.length;
}

/** Internal mutation to insert fresh sample items (replacing any prior seed items). */
export const insertDemoItems = internalMutation({
  args: {
    imageStorageId: v.optional(v.id("_storage")),
    imageBytes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const ownerId = await getAuthUserId(ctx);
    if (!ownerId) {
      throw new Error("Sign in first before loading sample items.");
    }
    await deleteSeedItemsForOwner(ctx, ownerId);

    const now = Date.now();
    const samples = [
      {
        h: 0.4,
        type: "link" as const,
        url: "https://docs.convex.dev/quickstart",
        siteName: "docs.convex.dev",
        title: "Quickstarts | Convex Developer Hub",
        text: "Backend setup reference for Stash.",
        tags: ["dev"],
        pinned: true,
        archived: false,
        read: true,
      },
      {
        h: 1.5,
        type: "link" as const,
        url: "https://react.dev/learn",
        siteName: "react.dev",
        title: "Quick Start – React",
        text: "",
        tags: ["dev", "react"],
        pinned: true,
        archived: false,
        read: true,
      },
      {
        h: 2.5,
        type: "text" as const,
        text: "Weekend trip packing list\n- [x] Book train tickets\n- [ ] Pack charger & power bank\n- [ ] Grab sunscreen\n- [ ] Download offline maps",
        tags: ["travel"],
        pinned: true,
        archived: false,
        read: true,
      },
      {
        h: 4,
        type: "link" as const,
        url: "https://www.youtube.com/watch?v=Tn6-PIqc4UM",
        siteName: "YouTube",
        title: "React in 100 Seconds",
        text: "",
        tags: ["video", "react"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 4.5,
        type: "link" as const,
        url: "https://www.youtube.com/watch?v=rfscVS0vtbw&t=120",
        siteName: "YouTube",
        title: "Learn Python - Full Course for Beginners [Tutorial]",
        text: "Start at 2:00 for the setup walkthrough.",
        tags: ["video", "python"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 6,
        type: "link" as const,
        url: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
        siteName: "YouTube",
        title: "YouTube Developers Live: Embedded Web Player Customization",
        text: "",
        tags: ["video", "dev"],
        pinned: false,
        archived: false,
        read: true,
      },
      {
        h: 5,
        type: "link" as const,
        url: "https://vite.dev/guide/",
        siteName: "vite.dev",
        title: "Getting Started | Vite",
        text: "",
        tags: ["dev"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 7,
        type: "image" as const,
        text: "Moodboard: hills & sun (sample image)",
        tags: ["design"],
        pinned: false,
        archived: false,
        read: true,
        imageStorageId: args.imageStorageId,
        imageWidth: 800,
        imageHeight: 480,
        imageBytes: args.imageBytes,
      },
      {
        h: 12,
        type: "link" as const,
        url: "https://github.com/get-convex/convex-backend",
        siteName: "github.com",
        title: "convex/convex-backend: The open-source reactive database for app developers",
        text: "",
        tags: ["dev", "oss"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 28,
        type: "link" as const,
        url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout",
        siteName: "developer.mozilla.org",
        title: "CSS grid layout - MDN Web Docs",
        text: "",
        tags: ["design", "css"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 34,
        type: "text" as const,
        text: "Idea: a tiny CLI that pipes anything from the terminal straight into Stash.\n\necho 'check server logs' | stash add",
        tags: ["ideas"],
        pinned: false,
        archived: false,
        read: true,
      },
      {
        h: 52,
        type: "text" as const,
        text: "Quick 10-min garlic chili noodles\n- Boil udon or ramen noodles\n- Sizzle garlic, chili flakes, and scallions in neutral oil\n- Toss with soy sauce, black vinegar, and sesame oil",
        tags: ["recipes"],
        pinned: false,
        archived: false,
        read: true,
      },
      {
        h: 78,
        type: "text" as const,
        text: "Q3 reading list — finished all 4 books. Keeping in archive for reference.",
        tags: ["reading"],
        pinned: false,
        archived: true,
        read: true,
      },
      {
        h: 100,
        type: "text" as const,
        text: "Old Wi-Fi password draft (you can restore or delete forever from Trash).",
        tags: [],
        pinned: false,
        archived: false,
        read: true,
        trashedAt: now,
      },
    ];

    for (const s of samples) {
      const createdAt = now - s.h * HOUR;
      const id = await ctx.db.insert("items", {
        ownerId,
        type: s.type,
        text: s.text,
        url: s.url,
        title: s.title,
        siteName: s.siteName,
        imageStorageId: s.imageStorageId,
        imageWidth: s.imageWidth,
        imageHeight: s.imageHeight,
        imageBytes: s.imageBytes,
        tags: s.tags,
        pinned: s.pinned,
        archived: s.archived,
        read: s.read,
        trashedAt: "trashedAt" in s ? s.trashedAt : undefined,
        loading: s.type === "link",
        isSeed: true,
        searchText: [
          s.text,
          s.title ?? "",
          s.url ?? "",
          s.siteName ?? "",
          s.tags.join(" "),
        ]
          .filter(Boolean)
          .join(" "),
        createdAt,
        updatedAt: createdAt,
      });

      if (s.type === "link" && s.url) {
        await ctx.scheduler.runAfter(0, internal.metadata.fetchLinkMetadata, {
          itemId: id,
          url: s.url,
        });
      }
    }

    return { count: samples.length };
  },
});

/** Load rich sample items (links, notes, checklist, image, archived, trashed). Replaces any existing sample items. */
export const demo = action({
  args: {},
  handler: async (ctx): Promise<{ count: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Sign in first before loading sample items.");
    }

    const blob = new Blob([SAMPLE_SVG], { type: "image/svg+xml" });
    const imageStorageId = await ctx.storage.store(blob);

    return await ctx.runMutation(internal.seed.insertDemoItems, {
      imageStorageId,
      imageBytes: blob.size,
    });
  },
});

/** Unload all sample items (and their stored sample images) for the current user. */
export const clearDemo = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const removed = await deleteSeedItemsForOwner(ctx, userId);
    return { removed };
  },
});
