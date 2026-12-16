import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    username: v.optional(v.string()),
    name: v.optional(v.string()),
    role: v.optional(v.union(v.literal("owner"), v.literal("member"))),
  }),

  items: defineTable({
    ownerId: v.id("users"),
    type: v.union(v.literal("text"), v.literal("link"), v.literal("image")),
    text: v.string(),
    url: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    siteName: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    faviconUrl: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    imageWidth: v.optional(v.number()),
    imageHeight: v.optional(v.number()),
    imageBytes: v.optional(v.number()),
    tags: v.array(v.string()),
    pinned: v.boolean(),
    archived: v.boolean(),
    read: v.boolean(),
    trashedAt: v.optional(v.number()),
    snoozedUntil: v.optional(v.number()),
    status: v.optional(
      v.union(
        v.literal("shortlisted"),
        v.literal("contacted"),
        v.literal("visited"),
        v.literal("ruled_out"),
      ),
    ),
    loading: v.optional(v.boolean()),
    isSeed: v.optional(v.boolean()),
    searchText: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner_created", ["ownerId", "createdAt"])
    .index("by_owner_pinned", ["ownerId", "pinned"])
    .index("by_owner_url", ["ownerId", "url"])
    .index("by_owner_seed", ["ownerId", "isSeed"])
    .index("by_trashed", ["trashedAt"])
    .searchIndex("search_items", {
      searchField: "searchText",
      filterFields: ["ownerId", "type", "archived"],
    }),

  settings: defineTable({
    ownerId: v.id("users"),
    imageStorageEnabled: v.boolean(),
    theme: v.union(v.literal("auto"), v.literal("light"), v.literal("dark")),
    defaultView: v.union(v.literal("list"), v.literal("grid")),
    sort: v.union(v.literal("new"), v.literal("old"), v.literal("az")),
    accent: v.number(),
    customAccent: v.optional(v.string()),
    onboardingSeen: v.boolean(),
    installDismissed: v.boolean(),
    autoTagEnabled: v.optional(v.boolean()),
    domainTagRules: v.optional(
      v.array(v.object({ domain: v.string(), tag: v.string() })),
    ),
    keywordTagRules: v.optional(
      v.array(v.object({ keyword: v.string(), tag: v.string() })),
    ),
    resurfaceEnabled: v.optional(v.boolean()),
  }).index("by_owner", ["ownerId"]),

  collections: defineTable({
    ownerId: v.id("users"),
    slug: v.string(),
    tag: v.string(),
    title: v.string(),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_slug", ["slug"]),

  vaults: defineTable({
    ownerId: v.id("users"),
    kdf: v.string(),
    kdfSalt: v.string(),
    kdfParams: v.string(),
    wrappedDek: v.string(),
    wrappedDekIv: v.string(),
    verifierCiphertext: v.string(),
    verifierIv: v.string(),
    lastVerifiedAt: v.optional(v.number()),
    createDayStart: v.optional(v.number()),
    createDayCount: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerId"]),

  vaultItems: defineTable({
    ownerId: v.id("users"),
    ciphertext: v.string(),
    iv: v.string(),
    pinned: v.boolean(),
    trashedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner_created", ["ownerId", "createdAt"])
    .index("by_trashed", ["trashedAt"]),
});
