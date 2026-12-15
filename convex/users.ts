import { v } from "convex/values";
import { internalMutation } from "./_generated/server";

/** Create a user, enforcing single-owner sign-up unless ALLOW_SIGNUP=true. */
export const createUserPassword = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  handler: async (ctx) => {
    const allowSignup = process.env.ALLOW_SIGNUP === "true";
    if (!allowSignup) {
      const existingUser = await ctx.db.query("users").first();
      if (existingUser) {
        throw new Error(
          "Sign-ups are disabled on this single-user Stash instance.",
        );
      }
    }
    return await ctx.db.insert("users", {});
  },
});
