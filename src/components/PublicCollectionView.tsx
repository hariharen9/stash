import { useState } from "react";
import { useQuery } from "convex/react";
import { Copy, ExternalLink } from "lucide-react";
import { convexApi } from "../lib/convexApi";
import { timeAgo } from "../lib/group";
import { detectLinkMeta } from "../lib/linkKinds";
import { ITEM_STATUS_LIST } from "../lib/types";
import { colorForString, getHostname } from "../lib/url";

interface PublicCollectionViewProps {
  slug: string;
}

/** Public read-only neobrutalist collection page rendered at /s/<slug>. */
export function PublicCollectionView({ slug }: PublicCollectionViewProps) {
  const data = useQuery(convexApi.collections.getPublic, { slug });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (data === undefined) {
    return (
      <div className="splash-wrap" role="status">
        <div className="splash-card">
          <div className="splash-top">
            <span className="logo">Stash</span>
            <span className="mut">public collection</span>
          </div>
          <div className="mut" style={{ textAlign: "center" }}>
            Loading collection…
          </div>
        </div>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="auth-wrap">
        <div className="auth-card">
          <div className="row">
            <span className="logo">Stash</span>
            <span className="sp" />
            <span className="mut">404</span>
          </div>
          <h1>Collection not found</h1>
          <p className="mut">
            This shared collection may have been unpublished or removed.
          </p>
          <a href="/" className="btn pri" style={{ textAlign: "center", textDecoration: "none" }}>
            Go to Stash
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "880px", margin: "0 auto", padding: "24px 16px 64px" }}>
      <header
        style={{
          position: "static",
          marginBottom: "20px",
          border: "3px solid var(--ink)",
          borderRadius: "14px",
          boxShadow: "var(--sh)",
          background: "var(--card)",
          padding: "16px 20px",
        }}
      >
        <div className="row" style={{ flexWrap: "wrap", gap: "10px" }}>
          <a href="/" className="logo" style={{ textDecoration: "none" }}>
            Stash
          </a>
          <span
            className="badge"
            style={{
              background: `color-mix(in srgb, ${colorForString(data.tag)} 55%, var(--card))`,
            }}
          >
            #{data.tag}
          </span>
          <span className="mut">
            {data.items.length} item{data.items.length === 1 ? "" : "s"}
          </span>
          <span className="sp" />
          <a
            href="/"
            className="btn pri"
            style={{ textDecoration: "none" }}
          >
            Open Stash
          </a>
        </div>
      </header>

      {data.items.length === 0 ? (
        <div className="empty">
          <div style={{ fontSize: "42px" }}>📭</div>
          <b>No items in #{data.tag}</b>
          <p className="mut">Check back later.</p>
        </div>
      ) : (
        <div className="list">
          {data.items.map((item) => {
            const site = item.siteName || (item.url ? getHostname(item.url) : "");
            const linkMeta =
              item.type === "link" && item.url ? detectLinkMeta(item.url) : null;
            const title = item.title || item.text || site || "Saved item";

            return (
              <article key={item.id} className="card">
                <div className="row" style={{ marginBottom: "8px" }}>
                  <span
                    className="badge"
                    style={{
                      background: linkMeta ? linkMeta.badgeColor : "#8ce99a",
                    }}
                  >
                    {linkMeta ? linkMeta.badgeLabel : item.type === "text" ? "note" : item.type}
                  </span>
                  {(() => {
                    const statusMeta = ITEM_STATUS_LIST.find((s) => s.value === item.status);
                    return statusMeta ? (
                      <span className="badge" style={{ background: statusMeta.color }}>
                        {statusMeta.label}
                      </span>
                    ) : null;
                  })()}
                  <span className="sp" />
                  <span className="mut">{timeAgo(item.createdAt)}</span>
                </div>

                {item.type === "link" && item.thumbnailUrl && (
                  <div className="thumb thumb-rich" style={{ marginBottom: "10px" }}>
                    <img src={item.thumbnailUrl} alt={title} loading="lazy" />
                  </div>
                )}

                {item.type === "image" && item.imageUrl && (
                  <div className="thumb thumb-rich" style={{ marginBottom: "10px" }}>
                    <img src={item.imageUrl} alt={title} loading="lazy" />
                  </div>
                )}

                <h3 style={{ margin: "0 0 6px" }}>{title}</h3>
                {item.description && (
                  <p className="mut" style={{ margin: "0 0 8px" }}>
                    {item.description}
                  </p>
                )}
                {item.type === "text" && item.text && item.text !== title && (
                  <p style={{ whiteSpace: "pre-wrap", margin: "0 0 8px" }}>
                    {item.text}
                  </p>
                )}

                <div className="row" style={{ marginTop: "8px", gap: "8px" }}>
                  <button
                    type="button"
                    className="btn icon-btn"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        item.type === "link" ? item.url ?? "" : item.text,
                      );
                      setCopiedId(item.id);
                      window.setTimeout(() => setCopiedId(null), 1500);
                    }}
                  >
                    <Copy size={14} strokeWidth={2.5} aria-hidden="true" />
                    <span>{copiedId === item.id ? "Copied ✓" : "Copy"}</span>
                  </button>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn pri icon-btn"
                      style={{ textDecoration: "none" }}
                    >
                      <ExternalLink size={14} strokeWidth={2.5} aria-hidden="true" />
                      <span>Open</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
