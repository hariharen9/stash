import { ArrowLeft } from "lucide-react";

/** Custom neobrutalist 404 page for unknown routes. */
export function NotFoundPage() {
  return (
    <div className="auth-wrap" style={{ minHeight: "100dvh", padding: "24px 16px" }}>
      <div
        className="auth-card"
        style={{
          maxWidth: "480px",
          width: "100%",
          boxShadow: "8px 8px 0 var(--ink)",
          textAlign: "left",
        }}
      >
        <div className="row" style={{ marginBottom: "6px" }}>
          <a href="/" className="logo" style={{ textDecoration: "none" }}>
            Stash
          </a>
          <span className="sp" />
          <span
            className="badge"
            style={{
              background: "#ff6b6b",
              color: "#161616",
              fontSize: "13px",
              padding: "3px 10px",
              transform: "rotate(2deg)",
            }}
          >
            404 · NOT FOUND
          </span>
        </div>

        <h1 style={{ margin: "6px 0 8px", fontSize: "30px", lineHeight: 1.1 }}>
          This page isn’t in your stash.
        </h1>

        <p className="mut" style={{ margin: "0 0 16px", lineHeight: 1.5 }}>
          The link you followed may be broken, moved, or never existed. Head back
          to your inbox to capture or search your saves.
        </p>

        <div className="row" style={{ gap: "10px", flexWrap: "wrap" }}>
          <a
            href="/"
            className="btn pri icon-btn"
            style={{ textDecoration: "none", flex: "1 1 auto" }}
          >
            <ArrowLeft size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Back to Stash</span>
          </a>
          <a
            href="https://github.com/hariharen9/stash"
            target="_blank"
            rel="noopener noreferrer"
            className="btn icon-btn"
            style={{ textDecoration: "none" }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </div>
  );
}
