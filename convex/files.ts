import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation } from "./_generated/server";
import { isOwnerUser } from "./users";

/** Generate a short-lived Convex file upload URL for the instance owner when image storage is enabled. */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    if (!(await isOwnerUser(ctx, userId))) {
      throw new Error("Image uploads are only enabled for the instance owner");
    }

    const settings = await ctx.db
      .query("settings")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .unique();

    if (settings && !settings.imageStorageEnabled) {
      throw new Error("Image storage is disabled in Settings");
    }

    return await ctx.storage.generateUploadUrl();
  },
});
