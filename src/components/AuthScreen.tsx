import { useRef, useState, type FormEvent } from "react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { useQuery } from "convex/react";
import {
  ArrowRight,
  Check,
  Clock,
  FolderKanban,
  Globe,
  Layers,
  Share2,
  Sparkles,
  Table2,
  WifiOff,
  Zap,
} from "lucide-react";
import { convexApi } from "../lib/convexApi";

function GithubMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function formatAuthError(error: {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
  retryAfterMs?: number;
}): string {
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

const LINK_TYPES: ReadonlyArray<{ label: string; color: string; desc: string }> = [
  { label: "▶ YouTube", color: "#ff6b6b", desc: "oEmbed title & timestamp player" },
  { label: "GitHub", color: "#d0bfff", desc: "Stars, language, license & card" },
  { label: "𝕏 / Twitter", color: "#dee2e6", desc: "Author, post text & photos" },
  { label: "♫ Spotify", color: "#69db7c", desc: "Embedded track/album player" },
  { label: "▶ Vimeo", color: "#4dabf7", desc: "Embedded video & author" },
  { label: "Figma", color: "#f783ac", desc: "Interactive design embed" },
  { label: "Y Hacker News", color: "#ff922b", desc: "Score, comments & author" },
  { label: "Stack Overflow", color: "#ffd43b", desc: "Votes, answers & tags" },
  { label: "npm & PyPI", color: "#ffa8a8", desc: "Version, license & install cmd" },
  { label: "Wikipedia", color: "#e9ecef", desc: "Clean REST summary & image" },
  { label: "Reddit", color: "#ffa94d", desc: "oEmbed post title & sub" },
  { label: "📄 PDF", color: "#ffc9c9", desc: "Inline viewer + Docs fallback" },
  { label: "🖼 Images", color: "#ff7eb6", desc: "WebP compression & lightbox" },
  { label: "🌐 Any Webpage", color: "#74c0fc", desc: "OG metadata + live preview" },
];

const BENTO_FEATURES = [
  {
    icon: Zap,
    color: "#ffd93d",
    title: "Capture in under a second",
    body: "Press Ctrl/Cmd + V anywhere, drag & drop, or paste 5 links from a chat and split them into separate enriched cards in one click.",
  },
  {
    icon: Sparkles,
    color: "#74c0fc",
    title: "Auto-tagging & Smart Views",
    body: "Automatically tags YouTube, GitHub, PDFs, and custom domains/keywords. Filter instantly by Untagged, Videos, PDFs, or Site.",
  },
  {
    icon: Table2,
    color: "#8ce99a",
    title: "Cards + Comparison Table",
    body: "Browse as tactile cards or switch to a side-by-side Table with inline quick notes and status pills (Shortlisted, Follow up, Done).",
  },
  {
    icon: WifiOff,
    color: "#ffa94d",
    title: "Offline-first + Android Share",
    body: "IndexedDB queue never drops a save—even offline. Install as a PWA on Android to share links and notes straight from any app.",
  },
  {
    icon: Clock,
    color: "#d0bfff",
    title: "Checklists & Snooze reminders",
    body: "Toggle - [ ] todos right on timeline cards. Snooze items until Tomorrow, Weekend, or Next Monday—they resurface when due.",
  },
  {
    icon: Share2,
    color: "#ff7eb6",
    title: "Tag Manager & Public Lists",
    body: "Rename, merge, or clean up tags globally, and publish any tag as a clean read-only /s/<slug> page to share with friends.",
  },
];

/** Full neobrutalist landing page with integrated sign-in / sign-up experience. */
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

  const authCardRef = useRef<HTMLDivElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);

  const effectiveMode = canSignUp === false ? "signIn" : mode;
  const submitting = signingIn || signingUp;

  const focusAuth = (nextMode: "signIn" | "signUp") => {
    if (canSignUp !== false) setMode(nextMode);
    authCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => usernameRef.current?.focus(), 250);
  };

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
    <div className="lp">
      {/* Top Navbar */}
      <nav className="lp-nav" aria-label="Primary">
        <div className="lp-nav-in">
          <div className="row" style={{ gap: "10px" }}>
            <span className="logo">Stash</span>
            <span className="lp-tagline mob-hide">save it, find it</span>
          </div>

          <div className="lp-nav-links mob-hide">
            <a href="#features">Features</a>
            <a href="#intelligence">Link Intelligence</a>
            <a href="#selfhost">Import &amp; Self-Host</a>
            <a
              href="https://github.com/hariharen9/stash"
              target="_blank"
              rel="noopener noreferrer"
              className="row"
              style={{ gap: "5px" }}
            >
              <GithubMark size={15} />
              <span>GitHub</span>
            </a>
          </div>

          <div className="row" style={{ gap: "8px" }}>
            {canSignUp ? (
              <button
                type="button"
                className="btn pri"
                onClick={() => focusAuth("signUp")}
              >
                Get started
              </button>
            ) : (
              <button
                type="button"
                className="btn pri"
                onClick={() => focusAuth("signIn")}
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Hero + Auth Card */}
      <section className="lp-hero">
        <div className="lp-hero-copy">
          <div className="lp-eyebrow">
            <span>⚡ OPEN SOURCE · OFFLINE-FIRST · BYOB CONVEX</span>
          </div>

          <h1 className="lp-h1">
            Stop losing links in your{" "}
            <span className="lp-hl">WhatsApp self-chat.</span>
          </h1>

          <p className="lp-sub">
            <strong>Stash</strong> is a fast, neobrutalist save-for-later inbox
            for links, notes, checklists, and images—with automatic server-side
            enrichment, offline IndexedDB sync, and instant search.
          </p>

          <div className="lp-cta-row">
            {canSignUp && (
              <button
                type="button"
                className="btn pri lp-cta-btn"
                onClick={() => focusAuth("signUp")}
              >
                <span>Create Free Account</span>
                <ArrowRight size={17} strokeWidth={2.6} aria-hidden="true" />
              </button>
            )}
            <a
              href="https://github.com/hariharen9/stash"
              target="_blank"
              rel="noopener noreferrer"
              className="btn lp-cta-btn"
              style={{ textDecoration: "none" }}
            >
              <GithubMark size={17} />
              <span>Star on GitHub</span>
            </a>
          </div>

          <div className="lp-checks">
            <span>
              <Check size={14} strokeWidth={3} aria-hidden="true" /> Free &amp; MIT
            </span>
            <span>
              <Check size={14} strokeWidth={3} aria-hidden="true" /> Zero API keys
            </span>
            <span>
              <Check size={14} strokeWidth={3} aria-hidden="true" /> Android PWA Share Target
            </span>
          </div>
        </div>

        {/* Auth Card */}
        <div ref={authCardRef} className="auth-card lp-auth-card">
          {canSignUp ? (
            <div className="set-seg" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === "signIn"}
                className={`btn set-seg-btn${effectiveMode === "signIn" ? " pri" : ""}`}
                onClick={() => {
                  setMode("signIn");
                  setError(null);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={effectiveMode === "signUp"}
                className={`btn set-seg-btn${effectiveMode === "signUp" ? " pri" : ""}`}
                onClick={() => {
                  setMode("signUp");
                  setError(null);
                }}
              >
                Create account
              </button>
            </div>
          ) : (
            <div className="row">
              <span className="logo">Stash</span>
              <span className="sp" />
              <span className="mut">self-hosted</span>
            </div>
          )}

          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: "22px" }}>
              {effectiveMode === "signUp"
                ? "Create your Stash account"
                : "Welcome back"}
            </h2>
            <p className="mut" style={{ margin: 0, fontSize: "13px" }}>
              {effectiveMode === "signUp"
                ? "Hosted instance: save unlimited links, notes & checklists (images are owner-only)."
                : "Sign in to access your links, notes, and checklists."}
            </p>
          </div>

          {error && <div className="auth-err">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label htmlFor="auth-username">Username</label>
            <input
              ref={usernameRef}
              id="auth-username"
              className="fld"
              type="text"
              required
              placeholder="e.g. hari"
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
              placeholder="8+ characters"
              autoComplete={
                effectiveMode === "signUp" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
            />
            <button
              type="submit"
              className="btn pri"
              style={{ width: "100%", padding: "11px 16px" }}
              disabled={submitting}
            >
              {submitting
                ? "Working…"
                : effectiveMode === "signUp"
                  ? "Create account →"
                  : "Sign in →"}
            </button>
          </form>
        </div>
      </section>

      {/* Product Preview Frame */}
      <section className="lp-section">
        <div className="lp-browser">
          <div className="lp-browser-bar">
            <div className="lp-dots" aria-hidden="true">
              <span style={{ background: "#ff6b6b" }} />
              <span style={{ background: "#ffd93d" }} />
              <span style={{ background: "#8ce99a" }} />
            </div>
            <div className="lp-url">https://stash-this.netlify.app</div>
            <span className="badge" style={{ background: "#8ce99a" }}>
              ● Live Sync
            </span>
          </div>
          <img
            src="/og-cover.jpg"
            alt="Stash interface showing Quick Capture, sidebar filters, colored tags, and link and checklist cards"
            className="lp-preview-img"
            loading="lazy"
          />
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="lp-section">
        <div className="lp-sec-head">
          <span className="badge" style={{ background: "#ffd93d" }}>
            FEATURES
          </span>
          <h2>Built for speed, designed to actually find things later.</h2>
          <p className="mut">
            Every interaction is tuned for zero friction—from instant paste to
            side-by-side comparison.
          </p>
        </div>

        <div className="lp-bento">
          {BENTO_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article key={feat.title} className="lp-bento-card">
                <span
                  className="lp-bento-ico"
                  style={{ background: feat.color }}
                >
                  <Icon size={20} strokeWidth={2.5} aria-hidden="true" />
                </span>
                <h3>{feat.title}</h3>
                <p className="mut">{feat.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Smart Link Intelligence */}
      <section id="intelligence" className="lp-section">
        <div className="lp-sec-head">
          <span className="badge" style={{ background: "#74c0fc" }}>
            LINK INTELLIGENCE
          </span>
          <h2>14+ link types enriched server-side. Zero API keys.</h2>
          <p className="mut">
            Convex actions fetch metadata with a 5-second timeout—bypassing
            browser CORS and falling back cleanly when sites block scrapers.
          </p>
        </div>

        <div className="lp-intel-grid">
          {LINK_TYPES.map((lt) => (
            <div key={lt.label} className="lp-intel-pill">
              <span className="badge" style={{ background: lt.color }}>
                {lt.label}
              </span>
              <span className="mut">{lt.desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Import / Export & Self-Host */}
      <section id="selfhost" className="lp-section">
        <div className="lp-split">
          <div className="lp-bento-card" style={{ background: "var(--card)" }}>
            <span className="lp-bento-ico" style={{ background: "#8ce99a" }}>
              <FolderKanban size={20} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h3>Zero lock-in: Import &amp; Export anywhere</h3>
            <p className="mut">
              Drop in your Chrome, Firefox, or Safari{" "}
              <code>bookmarks.html</code>, Pocket CSV/HTML, Raindrop CSV, or
              Markdown—and export anytime as JSON, Bookmarks HTML, CSV, or
              Markdown.
            </p>
          </div>

          <div className="lp-bento-card" style={{ background: "var(--card)" }}>
            <span className="lp-bento-ico" style={{ background: "#d0bfff" }}>
              <Layers size={20} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h3>Try it hosted, or self-host in 5 minutes</h3>
            <p className="mut">
              Sign up above to start stashing right away, or clone the repo and
              run <code>npx convex dev</code> for your own private Convex
              backend with full image storage.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="lp-section">
        <div className="lp-cta-banner">
          <div>
            <h2 style={{ margin: "0 0 6px" }}>Ready to clean up your tabs?</h2>
            <p className="mut" style={{ margin: 0 }}>
              Create your account in 10 seconds—or self-host on Convex for free.
            </p>
          </div>
          <div className="row" style={{ gap: "10px", flexWrap: "wrap" }}>
            {canSignUp && (
              <button
                type="button"
                className="btn pri"
                onClick={() => focusAuth("signUp")}
              >
                Create account →
              </button>
            )}
            <a
              href="https://github.com/hariharen9/stash"
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
              style={{ textDecoration: "none" }}
            >
              <Globe size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>GitHub Repo</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-foot">
        <div className="row" style={{ gap: "10px" }}>
          <span className="logo" style={{ fontSize: "18px" }}>
            Stash
          </span>
          <span className="mut">MIT License · Open Source</span>
        </div>
        <div className="row" style={{ gap: "14px", flexWrap: "wrap" }}>
          <a href="https://hariharen.space" target="_blank" rel="noopener noreferrer">
            Built by HariHaren
          </a>
          <a
            href="https://github.com/hariharen9/stash"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
