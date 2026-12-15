import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { components, internal } from "./_generated/api";
import { query } from "./_generated/server";

const auth = setupConvexAuth({ component: components.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const {
  signUpWithUsernamePassword,
  signInWithUsernamePassword,
  changePassword,
} = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({
  createUser: internal.users.createUserPassword,
});

/** Check whether new account registration is currently permitted. */
export const canSignUp = query({
  args: {},
  handler: async (ctx) => {
    if (process.env.ALLOW_SIGNUP === "true") return true;
    const existingUser = await ctx.db.query("users").first();
    return existingUser === null;
  },
});
