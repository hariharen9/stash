import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { isOwnerUser } from "./users";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

async function requireUserId(ctx: QueryCtx | MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Not authenticated");
  return userId;
}

async function getVaultRow(
  ctx: QueryCtx | MutationCtx,
  ownerId: Id<"users">,
): Promise<Doc<"vaults"> | null> {
  return await ctx.db
    .query("vaults")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .unique();
}

async function requireOwnedVaultItem(
  ctx: MutationCtx,
  userId: Id<"users">,
  id: Id<"vaultItems">,
): Promise<Doc<"vaultItems">> {
  const item = await ctx.db.get(id);
  if (!item || item.ownerId !== userId) {
    throw new ConvexError("Vault item not found");
  }
  return item;
}

function startOfDay(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Current user's vault status: whether a vault exists and when it was last verified. */
export const status = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const row = await getVaultRow(ctx, userId);
    return {
      exists: row !== null,
      lastVerifiedAt: row?.lastVerifiedAt ?? null,
    };
  },
});

/** Return the vault's KDF/wrapped-key material so the client can derive and unwrap the key. */
export const getUnlockMaterial = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const row = await getVaultRow(ctx, userId);
    if (!row) return null;
    return {
      kdf: row.kdf,
      kdfSalt: row.kdfSalt,
      kdfParams: row.kdfParams,
      wrappedDek: row.wrappedDek,
      wrappedDekIv: row.wrappedDekIv,
      verifierCiphertext: row.verifierCiphertext,
      verifierIv: row.verifierIv,
    };
  },
});

/** Create the vault record. Client generates the random data key and wrapped key material. */
export const setup = mutation({
  args: {
    kdf: v.string(),
    kdfSalt: v.string(),
    kdfParams: v.string(),
    wrappedDek: v.string(),
    wrappedDekIv: v.string(),
    verifierCiphertext: v.string(),
    verifierIv: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!(await isOwnerUser(ctx, userId))) {
      throw new ConvexError("Vault is owner-only");
    }
    if (await getVaultRow(ctx, userId)) {
      throw new ConvexError("Vault already exists");
    }
    const now = Date.now();
    await ctx.db.insert("vaults", {
      ownerId: userId,
      kdf: args.kdf,
      kdfSalt: args.kdfSalt,
      kdfParams: args.kdfParams,
      wrappedDek: args.wrappedDek,
      wrappedDekIv: args.wrappedDekIv,
      verifierCiphertext: args.verifierCiphertext,
      verifierIv: args.verifierIv,
      lastVerifiedAt: now,
      createDayStart: startOfDay(now),
      createDayCount: 0,
      createdAt: now,
      updatedAt: now,
    });
    return { ok: true };
  },
});

/** Record that the client successfully decrypted the verifier (server never sees secrets). */
export const markVerified = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const row = await getVaultRow(ctx, userId);
    if (!row) throw new ConvexError("Vault not set up");
    const now = Date.now();
    await ctx.db.patch(row._id, { lastVerifiedAt: now, updatedAt: now });
    return null;
  },
});

/** Replace wrapped key material after a passphrase change. */
export const rotateKey = mutation({
  args: {
    kdf: v.string(),
    kdfSalt: v.string(),
    kdfParams: v.string(),
    wrappedDek: v.string(),
    wrappedDekIv: v.string(),
    verifierCiphertext: v.string(),
    verifierIv: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const row = await getVaultRow(ctx, userId);
    if (!row) throw new ConvexError("Vault not set up");
    if (!row.lastVerifiedAt || Date.now() - row.lastVerifiedAt > SEVEN_DAYS_MS) {
      throw new ConvexError("Vault session expired — unlock again");
    }
    const now = Date.now();
    await ctx.db.patch(row._id, {
      kdf: args.kdf,
      kdfSalt: args.kdfSalt,
      kdfParams: args.kdfParams,
      wrappedDek: args.wrappedDek,
      wrappedDekIv: args.wrappedDekIv,
      verifierCiphertext: args.verifierCiphertext,
      verifierIv: args.verifierIv,
      lastVerifiedAt: now,
      updatedAt: now,
    });
    return null;
  },
});

/** List all encrypted vault items (ciphertext only — decrypt client-side). */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const docs = await ctx.db
      .query("vaultItems")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .order("desc")
      .collect();
    return docs.map((doc) => ({
      id: doc._id,
      ciphertext: doc.ciphertext,
      iv: doc.iv,
      pinned: doc.pinned,
      trashedAt: doc.trashedAt ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));
  },
});

/** Store a new encrypted vault item. Requires a recently verified session. */
export const create = mutation({
  args: {
    ciphertext: v.string(),
    iv: v.string(),
    createdAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const row = await getVaultRow(ctx, userId);
    if (!row) throw new ConvexError("Vault not set up");
    const now = Date.now();
    if (!row.lastVerifiedAt || now - row.lastVerifiedAt > SEVEN_DAYS_MS) {
      throw new ConvexError("Vault session expired — unlock again");
    }
    const dayStart = startOfDay(now);
    const sameDay = (row.createDayStart ?? 0) === dayStart;
    await ctx.db.patch(row._id, {
      createDayStart: dayStart,
      createDayCount: (sameDay ? (row.createDayCount ?? 0) : 0) + 1,
      updatedAt: now,
    });
    const id = await ctx.db.insert("vaultItems", {
      ownerId: userId,
      ciphertext: args.ciphertext,
      iv: args.iv,
      pinned: false,
      createdAt: args.createdAt ?? now,
      updatedAt: now,
    });
    return { id };
  },
});

/** Replace the encrypted payload of a vault item. */
export const update = mutation({
  args: {
    id: v.id("vaultItems"),
    ciphertext: v.string(),
    iv: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await requireOwnedVaultItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, {
      ciphertext: args.ciphertext,
      iv: args.iv,
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Pin or unpin a vault item (non-secret boolean). */
export const setPinned = mutation({
  args: { id: v.id("vaultItems"), pinned: v.boolean() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await requireOwnedVaultItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, { pinned: args.pinned, updatedAt: Date.now() });
    return null;
  },
});

export const trash = mutation({
  args: { id: v.id("vaultItems") },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await requireOwnedVaultItem(ctx, userId, args.id);
    const now = Date.now();
    await ctx.db.patch(item._id, { trashedAt: now, updatedAt: now });
    return null;
  },
});

export const restore = mutation({
  args: { id: v.id("vaultItems") },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await requireOwnedVaultItem(ctx, userId, args.id);
    await ctx.db.patch(item._id, { trashedAt: undefined, updatedAt: Date.now() });
    return null;
  },
});

export const purge = mutation({
  args: { id: v.id("vaultItems") },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const item = await requireOwnedVaultItem(ctx, userId, args.id);
    await ctx.db.delete(item._id);
    return null;
  },
});

export const emptyTrash = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const docs = await ctx.db
      .query("vaultItems")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();
    let removed = 0;
    for (const doc of docs) {
      if (doc.trashedAt) {
        await ctx.db.delete(doc._id);
        removed++;
      }
    }
    return { removed };
  },
});

/** Permanently delete the vault, its key material, and all encrypted items. */
export const destroy = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const row = await getVaultRow(ctx, userId);
    if (!row) throw new ConvexError("Vault not set up");
    if (!row.lastVerifiedAt || Date.now() - row.lastVerifiedAt > SEVEN_DAYS_MS) {
      throw new ConvexError("Vault session expired — unlock again");
    }
    const docs = await ctx.db
      .query("vaultItems")
      .withIndex("by_owner_created", (q) => q.eq("ownerId", userId))
      .collect();
    for (const doc of docs) await ctx.db.delete(doc._id);
    await ctx.db.delete(row._id);
    return { removed: docs.length };
  },
});

/** Daily cron: purge vault items trashed more than 30 days ago. */
export const purgeExpiredTrash = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - THIRTY_DAYS_MS;
    const expired = await ctx.db
      .query("vaultItems")
      .withIndex("by_trashed", (q) =>
        q.gt("trashedAt", 0).lt("trashedAt", cutoff),
      )
      .collect();
    for (const item of expired) await ctx.db.delete(item._id);
  },
});
