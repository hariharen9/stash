import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { mutation } from "./_generated/server";

const HOUR = 3_600_000;

/**
 * Optional dev-only seed mutation.
 * Run manually via `npx convex run seed:demo` after signing in,
 * or invoke from a dev environment when testing with sample items.
 */
export const demo = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Sign in first before seeding demo items.");
    }

    const now = Date.now();
    const samples = [
      {
        h: 0.5,
        type: "link" as const,
        url: "https://nextjs.org/docs/app/getting-started",
        siteName: "nextjs.org",
        title: "Getting started: App Router docs",
        text: "",
        tags: ["dev"],
        pinned: true,
        archived: false,
        read: true,
      },
      {
        h: 2,
        type: "text" as const,
        text: "Packing list: charger, passport, earphones, two notebooks, sunscreen",
        tags: ["travel"],
        pinned: true,
        archived: false,
        read: true,
      },
      {
        h: 5,
        type: "link" as const,
        url: "https://www.youtube.com/watch?v=neobrutalism",
        siteName: "youtube.com",
        title: "Neobrutalism in UI design, explained",
        text: "",
        tags: ["design"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 27,
        type: "link" as const,
        url: "https://docs.convex.dev/quickstart",
        siteName: "docs.convex.dev",
        title: "Convex quickstart",
        text: "",
        tags: ["dev"],
        pinned: false,
        archived: false,
        read: false,
      },
      {
        h: 30,
        type: "text" as const,
        text: "Idea: a tiny CLI that pipes anything from the terminal straight into Stash.",
        tags: ["ideas"],
        pinned: false,
        archived: false,
        read: true,
      },
      {
        h: 70,
        type: "text" as const,
        text: "Weekend list\n- [x] book tickets\n- [ ] pack bag\n- [ ] charge power bank",
        tags: ["travel"],
        pinned: false,
        archived: false,
        read: true,
      },
      {
        h: 80,
        type: "text" as const,
        text: "Old note, already read. Lives in the archive.",
        tags: [],
        pinned: false,
        archived: true,
        read: true,
      },
      {
        h: 100,
        type: "text" as const,
        text: "Deleted note you can still restore.",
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
        ownerId: userId,
        type: s.type,
        text: s.text,
        url: s.url,
        title: s.title,
        siteName: s.siteName,
        tags: s.tags,
        pinned: s.pinned,
        archived: s.archived,
        read: s.read,
        trashedAt: "trashedAt" in s ? s.trashedAt : undefined,
        loading: s.type === "link",
        searchText: [s.text, s.title ?? "", s.url ?? "", s.siteName ?? "", s.tags.join(" ")]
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
