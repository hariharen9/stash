import { useState } from "react";
import { Clock, Copy, ExternalLink, Pencil, Star } from "lucide-react";
import { ITEM_STATUS_LIST, type ItemStatus, type StashItem } from "../lib/types";
import type { CardAction } from "../components/ItemCard";
import { detectLinkMeta } from "../lib/linkKinds";

interface DetailSheetProps {
  item: StashItem;
  onToggleCheckbox: (item: StashItem, lineIndex: number) => void;
  onAction: (action: CardAction, item: StashItem) => void;
  onSetStatus?: (item: StashItem, status: ItemStatus | undefined) => void;
  onEdit: (item: StashItem) => void;
  onSelectTag: (tag: string) => void;
  onClose: () => void;
}

const BADGE_COLORS: Record<StashItem["type"], string> = {
  link: "#74c0fc",
  text: "#8ce99a",
  image: "#ff7eb6",
};

/** Centered detail modal with link preview, tappable - [ ] checklists, tags, and quick actions. */
export function DetailSheet({
  item,
  onToggleCheckbox,
  onAction,
  onSetStatus,
  onEdit,
  onSelectTag,
  onClose,
}: DetailSheetProps) {
  const [useDocsViewer, setUseDocsViewer] = useState(false);
  const [previewPage, setPreviewPage] = useState(false);
  const lines = (item.text || "").split("\n");
  const linkMeta =
    item.type === "link" && item.url ? detectLinkMeta(item.url) : null;
  const ytId = linkMeta?.ytId ?? null;
  const ytStart = linkMeta?.ytStart ?? null;
  const ytEmbed = ytId
    ? `https://www.youtube-nocookie.com/embed/${ytId}${ytStart ? `?start=${ytStart}` : ""}`
    : null;
  const vimeoEmbed = linkMeta?.vimeoId
    ? `https://player.vimeo.com/video/${linkMeta.vimeoId}`
    : null;
  const spotifyEmbed = linkMeta?.spotifyEmbed ?? null;
  const figmaEmbed = linkMeta?.figmaUrl
    ? `https://www.figma.com/embed?embed_host=stash&url=${encodeURIComponent(linkMeta.figmaUrl)}`
    : null;
  const videoEmbed = ytEmbed ?? vimeoEmbed ?? figmaEmbed;

  return (
    <div className="detail">
      <div className="row" style={{ marginBottom: "10px" }}>
        <span
          className="badge"
          style={{
            background: linkMeta
              ? linkMeta.badgeColor
              : BADGE_COLORS[item.type],
          }}
        >
          {linkMeta
            ? linkMeta.badgeLabel
            : item.type === "text"
              ? "note"
              : item.type}
        </span>
        {item.pinned && (
          <span className="badge" style={{ background: "var(--ac)" }}>
            ★ pinned
          </span>
        )}
        <span className="sp" />
        <span className="mut">
          {new Date(item.createdAt).toLocaleString()}
        </span>
      </div>

      {linkMeta?.kind === "pdf" && item.url ? (
        <div className="detail-pdf-wrap">
          <div className="row" style={{ marginBottom: "6px" }}>
            <span className="mut">PDF Viewer</span>
            <span className="sp" />
            <button
              type="button"
              className="tag"
              style={{ background: "var(--card)" }}
              onClick={() => setUseDocsViewer((v) => !v)}
            >
              {useDocsViewer ? "Use native viewer" : "Blocked? Try Docs viewer"}
            </button>
          </div>
          <div className="detail-pdf">
            <iframe
              src={
                useDocsViewer
                  ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(item.url)}`
                  : item.url
              }
              title={item.title || "PDF document"}
            />
          </div>
        </div>
      ) : videoEmbed ? (
        <div className="detail-video">
          <iframe
            src={videoEmbed}
            title={item.title || "Embedded preview"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : spotifyEmbed ? (
        <div style={{ marginBottom: "12px" }}>
          <iframe
            src={spotifyEmbed}
            title={item.title || "Spotify player"}
            width="100%"
            height="152"
            style={{
              border: "3px solid var(--ink)",
              borderRadius: "12px",
            }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      ) : (
        item.type === "link" &&
        item.url &&
        (previewPage ? (
          <div className="detail-pdf-wrap">
            <div className="row" style={{ marginBottom: "6px" }}>
              <span className="mut">
                Live preview (some sites block embedding)
              </span>
              <span className="sp" />
              <button
                type="button"
                className="tag"
                style={{ background: "var(--card)" }}
                onClick={() => setPreviewPage(false)}
              >
                Show summary
              </button>
            </div>
            <div className="detail-pdf">
              <iframe
                src={item.url}
                title={item.title || "Webpage preview"}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              />
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: "12px" }}>
            {item.thumbnailUrl && (
              <div className="detail-hero" style={{ marginBottom: "8px" }}>
                <img src={item.thumbnailUrl} alt="" />
              </div>
            )}
            <button
              type="button"
              className="tag"
              style={{ background: "var(--card)" }}
              onClick={() => setPreviewPage(true)}
            >
              🌐 Preview webpage here
            </button>
          </div>
        ))
      )}

      {item.type === "image" && item.imageUrl && (
        <div className="detail-hero">
          <img src={item.imageUrl} alt={item.text || "Saved image"} />
        </div>
      )}

      {item.title && <h2 className="detail-ttl">{item.title}</h2>}

      {item.url && (
        <p className="dom" style={{ margin: "0 0 10px" }}>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "inherit" }}
          >
            {item.url}
          </a>
        </p>
      )}

      {linkMeta?.npmPkg && (
        <pre style={{ marginBottom: "10px" }}>
          npm install {linkMeta.npmPkg}
        </pre>
      )}

      {linkMeta?.pypiPkg && (
        <pre style={{ marginBottom: "10px" }}>
          pip install {linkMeta.pypiPkg}
        </pre>
      )}

      {item.description && (
        <p className="detail-desc">{item.description}</p>
      )}

      {item.text && (
        <div className="detail-body">
          {lines.map((line, idx) => {
            const m = line.match(/^- \[( |x)\] (.*)/);
            if (m) {
              const checked = m[1] === "x";
              return (
                <label key={idx} className="detail-chk">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheckbox(item, idx)}
                  />
                  <span
                    style={
                      checked
                        ? { textDecoration: "line-through", opacity: 0.65 }
                        : undefined
                    }
                  >
                    {m[2]}
                  </span>
                </label>
              );
            }
            return <div key={idx}>{line || "\u00A0"}</div>;
          })}
        </div>
      )}

      {onSetStatus && !item.trashedAt && (
        <div className="row" style={{ gap: "6px", flexWrap: "wrap", margin: "10px 0" }}>
          <span className="mut" style={{ fontSize: "12px" }}>Status:</span>
          {ITEM_STATUS_LIST.map((s) => {
            const active = item.status === s.value;
            return (
              <button
                key={s.value}
                type="button"
                className="tag"
                style={{
                  background: active ? s.color : "var(--card)",
                  fontWeight: active ? 800 : 600,
                }}
                onClick={() => onSetStatus(item, active ? undefined : s.value)}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}

      {item.tags.length > 0 && (
        <div className="tags" style={{ margin: "10px 0" }}>
          {item.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag"
              style={{ background: "none" }}
              onClick={() => {
                onSelectTag(tag);
                onClose();
              }}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className="detail-foot">
        <button
          type="button"
          className="btn icon-btn"
          onClick={() => onAction("copy", item)}
        >
          <Copy size={15} strokeWidth={2.5} aria-hidden="true" />
          <span>Copy</span>
        </button>
        {item.type === "link" && (
          <button
            type="button"
            className="btn icon-btn"
            onClick={() => onAction("open", item)}
          >
            <ExternalLink size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Open</span>
          </button>
        )}
        <button
          type="button"
          className="btn icon-btn"
          onClick={() => onAction("pin", item)}
        >
          <Star
            size={15}
            strokeWidth={2.5}
            fill={item.pinned ? "currentColor" : "none"}
            aria-hidden="true"
          />
          <span>{item.pinned ? "Unpin" : "Pin"}</span>
        </button>
        <button
          type="button"
          className="btn icon-btn"
          onClick={() => onAction("snooze", item)}
        >
          <Clock size={15} strokeWidth={2.5} aria-hidden="true" />
          <span>Snooze</span>
        </button>
        <button
          type="button"
          className="btn icon-btn"
          onClick={() => onEdit(item)}
        >
          <Pencil size={15} strokeWidth={2.5} aria-hidden="true" />
          <span>Edit</span>
        </button>
        <span className="sp" />
        <button type="button" className="btn pri" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
