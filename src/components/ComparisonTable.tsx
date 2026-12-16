import { useState, type MouseEvent } from "react";
import {
  Clock,
  Copy,
  ExternalLink,
  Pencil,
  Star,
  Trash2,
} from "lucide-react";
import { timeAgo } from "../lib/group";
import { detectLinkMeta } from "../lib/linkKinds";
import { colorForString, getHostname } from "../lib/url";
import type { ItemStatus, StashItem } from "../lib/types";
import type { CardAction } from "./ItemCard";
import { StatusPicker } from "./StatusPicker";

interface ComparisonTableProps {
  items: StashItem[];
  onOpenDetail: (item: StashItem) => void;
  onSelectTag: (tag: string) => void;
  onSetStatus: (item: StashItem, status: ItemStatus | undefined) => void;
  onQuickNote: (item: StashItem, text: string) => void;
  onAction: (action: CardAction, item: StashItem) => void;
  onContextMenu: (ev: MouseEvent<HTMLElement>, item: StashItem) => void;
}

const BADGE_COLORS: Record<StashItem["type"], string> = {
  link: "#74c0fc",
  text: "#8ce99a",
  image: "#ff7eb6",
};

/** Responsive neobrutalist table view with thumbnails, kind badges, inline notes, and zero horizontal scroll. */
export function ComparisonTable({
  items,
  onOpenDetail,
  onSelectTag,
  onSetStatus,
  onQuickNote,
  onAction,
  onContextMenu,
}: ComparisonTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  return (
    <div className="cmp-wrap" role="table" aria-label="Items comparison table">
      <div className="cmp-head" role="row">
        <div role="columnheader">Item</div>
        <div role="columnheader">Notes</div>
        <div role="columnheader">Status</div>
        <div role="columnheader">Tags</div>
        <div role="columnheader" style={{ textAlign: "right" }}>
          Actions
        </div>
      </div>

      {items.map((item) => {
        const site =
          item.siteName || (item.url ? getHostname(item.url) : item.type);
        const linkMeta =
          item.type === "link" && item.url ? detectLinkMeta(item.url) : null;
        const thumbUrl =
          item.type === "image"
            ? item.imageUrl
            : item.thumbnailUrl ??
              (linkMeta?.ytId
                ? `https://i.ytimg.com/vi/${linkMeta.ytId}/hqdefault.jpg`
                : undefined);
        const showThumb = Boolean(thumbUrl && !failedThumbs[item.id]);
        const title = (
          item.title ||
          item.text ||
          site ||
          "Saved item"
        ).slice(0, 82);
        const isEditing = editingId === item.id;
        const noteText =
          item.type === "link"
            ? item.text
            : item.title
              ? item.text
              : "";

        return (
          <div
            key={item.id}
            role="row"
            className={`cmp-row${item.pinned ? " is-pinned" : ""}`}
            onContextMenu={(ev) => {
              ev.preventDefault();
              onContextMenu(ev, item);
            }}
          >
            <div className="cmp-cell cmp-item" role="cell">
              <div style={{ display: "flex", gap: "11px", alignItems: "flex-start" }}>
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  aria-label={`Open ${title}`}
                  style={{
                    flex: "0 0 44px",
                    width: "44px",
                    height: "44px",
                    borderRadius: "10px",
                    border: "2.5px solid var(--ink)",
                    background: colorForString(site || "?"),
                    overflow: "hidden",
                    padding: 0,
                    cursor: "pointer",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 800,
                    fontSize: "16px",
                    color: "#161616",
                    boxShadow: "2px 2px 0 var(--ink)",
                  }}
                >
                  {showThumb ? (
                    <img
                      src={thumbUrl}
                      alt=""
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                      onError={() =>
                        setFailedThumbs((prev) => ({
                          ...prev,
                          [item.id]: true,
                        }))
                      }
                    />
                  ) : (
                    (site[0] || "?").toUpperCase()
                  )}
                </button>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    className="row"
                    style={{ gap: "6px", marginBottom: "4px", flexWrap: "wrap" }}
                  >
                    <span
                      className="badge"
                      style={{
                        fontSize: "10px",
                        padding: "1px 6px",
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
                    <span className="mut" style={{ fontSize: "11px" }}>
                      {site} · {timeAgo(item.createdAt)}
                    </span>
                  </div>

                  <button
                    type="button"
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      textAlign: "left",
                      cursor: "pointer",
                      fontWeight: 800,
                      color: "inherit",
                      display: "block",
                      lineHeight: 1.3,
                      fontSize: "13.5px",
                      maxWidth: "100%",
                    }}
                    onClick={() => onOpenDetail(item)}
                  >
                    {title}
                  </button>

                  {item.description && (
                    <div
                      className="mut cmp-desc"
                      style={{
                        fontSize: "11.5px",
                        marginTop: "3px",
                        display: "-webkit-box",
                        WebkitLineClamp: 1,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {item.description}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="cmp-cell cmp-note" role="cell">
              {isEditing ? (
                <input
                  className="fld"
                  style={{
                    margin: 0,
                    padding: "6px 9px",
                    fontSize: "12px",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                  autoFocus
                  value={draft}
                  placeholder="Add a note…"
                  onChange={(ev) => setDraft(ev.target.value)}
                  onBlur={() => {
                    const next = draft.trim();
                    if (next !== item.text) onQuickNote(item, next);
                    setEditingId(null);
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter") {
                      ev.currentTarget.blur();
                    } else if (ev.key === "Escape") {
                      setEditingId(null);
                    }
                  }}
                />
              ) : (
                <button
                  type="button"
                  className={`cmp-note-btn${noteText ? " has-note" : ""}`}
                  style={{
                    background: noteText
                      ? "color-mix(in srgb, var(--ac) 28%, var(--bg))"
                      : "transparent",
                    border: noteText
                      ? "2px solid var(--ink)"
                      : "1.5px dashed color-mix(in srgb, var(--ink) 28%, transparent)",
                    padding: "5px 9px",
                    borderRadius: "8px",
                    textAlign: "left",
                    cursor: "text",
                    width: "100%",
                    color: noteText ? "var(--ink)" : "var(--mut)",
                    fontSize: "12px",
                    lineHeight: 1.35,
                  }}
                  title="Click to edit note"
                  onClick={() => {
                    setDraft(item.text);
                    setEditingId(item.id);
                  }}
                >
                  {noteText || "+ Add a note…"}
                </button>
              )}
            </div>

            <div className="cmp-cell cmp-status" role="cell">
              <StatusPicker
                value={item.status}
                onChange={(next) => onSetStatus(item, next)}
              />
            </div>

            <div className="cmp-cell cmp-tags" role="cell">
              {item.tags.length > 0 ? (
                <div className="row" style={{ flexWrap: "wrap", gap: "4px" }}>
                  {item.tags.slice(0, 4).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="tag"
                      style={{
                        fontSize: "10.5px",
                        background: `color-mix(in srgb, ${colorForString(t)} 45%, var(--card))`,
                      }}
                      onClick={() => onSelectTag(t)}
                    >
                      #{t}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="mut" style={{ fontSize: "12px" }}>
                  —
                </span>
              )}
            </div>

            <div className="cmp-cell cmp-actions" role="cell">
              <button
                type="button"
                className="btn"
                data-tip="Copy to clipboard"
                aria-label="Copy"
                onClick={() => onAction("copy", item)}
              >
                <Copy size={13} strokeWidth={2.5} aria-hidden="true" />
              </button>
              {item.type === "link" && (
                <button
                  type="button"
                  className="btn pri"
                  data-tip="Open link"
                  aria-label="Open"
                  onClick={() => onAction("open", item)}
                >
                  <ExternalLink size={13} strokeWidth={2.5} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="btn"
                data-tip={item.pinned ? "Unpin" : "Pin"}
                aria-label={item.pinned ? "Unpin" : "Pin"}
                style={
                  item.pinned
                    ? { background: "var(--ac)", color: "#161616" }
                    : undefined
                }
                onClick={() => onAction("pin", item)}
              >
                <Star
                  size={13}
                  strokeWidth={2.5}
                  fill={item.pinned ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className="btn"
                data-tip="Snooze / Remind me"
                aria-label="Snooze"
                onClick={() => onAction("snooze", item)}
              >
                <Clock size={13} strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn"
                data-tip="Edit"
                aria-label="Edit"
                onClick={() => onAction("edit", item)}
              >
                <Pencil size={13} strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn"
                data-tip="Move to Trash"
                aria-label="Delete"
                onClick={() => onAction("del", item)}
              >
                <Trash2 size={13} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
