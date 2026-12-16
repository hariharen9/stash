import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const DEFAULTS = {
  imageStorageEnabled: true,
  theme: "light" as const,
  defaultView: "list" as const,
  sort: "new" as const,
  accent: 0,
  customAccent: "",
  onboardingSeen: false,
  installDismissed: false,
  autoTagEnabled: true,
  domainTagRules: [] as Array<{ domain: string; tag: string }>,
  keywordTagRules: [] as Array<{ keyword: string; tag: string }>,
  resurfaceEnabled: true,
};

/** Get the signed-in user's settings, falling back to defaults. */
export const get = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return DEFAULTS;
    const row = await ctx.db
      .query("settings")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .unique();
    if (!row) return DEFAULTS;
    return {
      imageStorageEnabled: row.imageStorageEnabled,
      theme: row.theme,
      defaultView: row.defaultView,
      sort: row.sort,
      accent: row.accent,
      customAccent: row.customAccent ?? "",
      onboardingSeen: row.onboardingSeen,
      installDismissed: row.installDismissed,
      autoTagEnabled: row.autoTagEnabled ?? DEFAULTS.autoTagEnabled,
      domainTagRules: row.domainTagRules ?? DEFAULTS.domainTagRules,
      keywordTagRules: row.keywordTagRules ?? DEFAULTS.keywordTagRules,
      resurfaceEnabled: row.resurfaceEnabled ?? DEFAULTS.resurfaceEnabled,
    };
  },
});

/** Update one or more settings fields for the signed-in user. */
export const update = mutation({
  args: {
    imageStorageEnabled: v.optional(v.boolean()),
    theme: v.optional(
      v.union(v.literal("auto"), v.literal("light"), v.literal("dark")),
    ),
    defaultView: v.optional(v.union(v.literal("list"), v.literal("grid"))),
    sort: v.optional(v.union(v.literal("new"), v.literal("old"), v.literal("az"))),
    accent: v.optional(v.number()),
    customAccent: v.optional(v.string()),
    onboardingSeen: v.optional(v.boolean()),
    installDismissed: v.optional(v.boolean()),
    autoTagEnabled: v.optional(v.boolean()),
    domainTagRules: v.optional(
      v.array(v.object({ domain: v.string(), tag: v.string() })),
    ),
    keywordTagRules: v.optional(
      v.array(v.object({ keyword: v.string(), tag: v.string() })),
    ),
    resurfaceEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const existing = await ctx.db
      .query("settings")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, args);
      return;
    }

    await ctx.db.insert("settings", {
      ownerId: userId,
      ...DEFAULTS,
      ...args,
    });
  },
});
