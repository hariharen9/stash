import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import {
  internalMutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";

const DEFAULT_MAX_USERS = 30;

/** Resolve the configured user cap (default 30; 1 if ALLOW_SIGNUP=false). */
export function getMaxUsers(): number {
  if (process.env.ALLOW_SIGNUP === "false") return 1;
  const raw = process.env.MAX_USERS;
  if (raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1) return Math.floor(parsed);
  }
  return DEFAULT_MAX_USERS;
}

/** Check whether a user is the instance owner (supports legacy pre-role owner). */
export async function isOwnerUser(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
): Promise<boolean> {
  const user = await ctx.db.get(userId);
  if (!user) return false;
  if (user.role === "owner") return true;
  if (user.role === "member") return false;
  // Legacy owner created before the role field existed: treat earliest user as owner.
  const first = await ctx.db.query("users").order("asc").first();
  return first?._id === userId;
}

/** Return the current user's role flags. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const isOwner = await isOwnerUser(ctx, userId);
    return { isOwner };
  },
});

/** Create a user, enforcing the instance user cap (default 30). */
export const createUserPassword = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  handler: async (ctx) => {
    const maxUsers = getMaxUsers();
    const existingUsers = await ctx.db.query("users").collect();
    if (existingUsers.length >= maxUsers) {
      throw new Error(
        maxUsers === 1
          ? "Sign-ups are disabled on this single-user Stash instance."
          : `Sign-up limit (${maxUsers} users) reached on this Stash instance.`,
      );
    }
    const role = existingUsers.length === 0 ? "owner" : "member";
    return await ctx.db.insert("users", { role });
  },
});
