import { useState, type FormEvent } from "react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { useQuery } from "convex/react";
import { convexApi } from "../lib/convexApi";

function formatAuthError(error: { error: string; minimumLength?: number; maximumLength?: number; retryAfterMs?: number }): string {
  switch (error.error) {
    case "PASSWORD_TOO_SHORT":
      return `Password must be at least ${error.minimumLength ?? 8} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Password must be at most ${error.maximumLength ?? 128} characters.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "Password cannot start or end with spaces.";
    case "PASSWORD_TOO_COMMON":
      return "That password is too common — pick a stronger one.";
    case "USERNAME_TOO_SHORT":
      return `Username must be at least ${error.minimumLength ?? 3} characters.`;
    case "USERNAME_TOO_LONG":
      return `Username must be at most ${error.maximumLength ?? 64} characters.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "Username cannot start or end with spaces.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "Username contains invalid characters.";
    case "USERNAME_TAKEN":
      return "That username is already taken.";
    case "USER_NOT_FOUND":
    case "INVALID_CREDENTIALS":
      return "Invalid username or password.";
    case "RATE_LIMITED":
      return "Too many attempts — please wait a moment and try again.";
    default:
      return "Authentication failed. Check your credentials or if sign-ups are locked.";
  }
}

/** Neobrutalist sign-in / first-owner sign-up screen. */
export function AuthScreen() {
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword({
    signInWithUsernamePassword: convexApi.auth.signInWithUsernamePassword,
  });
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword({
    signUpWithUsernamePassword: convexApi.auth.signUpWithUsernamePassword,
  });
  const canSignUp = useQuery(convexApi.auth.canSignUp);
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const effectiveMode = canSignUp === false ? "signIn" : mode;
  const submitting = signingIn || signingUp;

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setError(null);
    const creds = { username: username.trim(), password };
    const result =
      effectiveMode === "signUp"
        ? await signUp(creds)
        : await signIn(creds);
    if (result.status !== "complete") {
      setError(formatAuthError(result.userError));
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="row">
          <span className="logo">Stash</span>
          <span className="sp" />
          <span className="mut">self-hosted</span>
        </div>

        <h1>
          {effectiveMode === "signUp"
            ? "Create your Stash account"
            : "Sign in to Stash"}
        </h1>
        <p className="mut" style={{ margin: 0 }}>
          {effectiveMode === "signUp"
            ? "Create an account to save links, notes, and checklists (first user is owner; member accounts are text & links only)."
            : "Save links, notes, and checklists to Stash."}
        </p>

        {error && <div className="auth-err">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="auth-username">Username</label>
          <input
            id="auth-username"
            className="fld"
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(ev) => setUsername(ev.target.value)}
          />
          <label htmlFor="auth-pw">Password</label>
          <input
            id="auth-pw"
            className="fld"
            type="password"
            required
            minLength={8}
            autoComplete={
              effectiveMode === "signUp" ? "new-password" : "current-password"
            }
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
          />
          <button
            type="submit"
            className="btn pri"
            style={{ width: "100%" }}
            disabled={submitting}
          >
            {submitting
              ? "Working…"
              : effectiveMode === "signUp"
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        {canSignUp && (
          <button
            type="button"
            className="btn"
            onClick={() =>
              setMode((m) => (m === "signIn" ? "signUp" : "signIn"))
            }
          >
            {effectiveMode === "signIn"
              ? "New here? Create an account"
              : "Already have an account? Sign in"}
          </button>
        )}
      </div>
    </div>
  );
}
