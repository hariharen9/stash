import { useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  Archive,
  ArchiveRestore,
  Check,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { useSwipe } from "../hooks/useSwipe";
import { timeAgo } from "../lib/group";
import { splitHighlight } from "../lib/search";
import { colorForString, getHostname } from "../lib/url";
import { detectLinkMeta } from "../lib/linkKinds";
import { formatDuration } from "../lib/youtube";
import { ITEM_STATUS_LIST, type ItemStatus, type StashItem } from "../lib/types";

export type CardAction =
  | "copy"
  | "open"
  | "read"
  | "pin"
  | "snooze"
  | "arch"
  | "edit"
  | "del"
  | "restore"
  | "purge";

interface ItemCardProps {
  item: StashItem;
  index: number;
  query: string;
  isSelecting: boolean;
  isSelected: boolean;
  animateIn: boolean;
  onToggleSelect: (id: string) => void;
  onStartSelect: (id: string) => void;
  onToggleCheckbox: (item: StashItem, lineIndex: number) => void;
  onOpenDetail: (item: StashItem) => void;
  onOpenLightbox: (item: StashItem) => void;
  onSelectTag: (tag: string) => void;
  onAction: (action: CardAction, item: StashItem) => void;
  onSetStatus?: (item: StashItem, status: ItemStatus | undefined) => void;
  onQuickNote?: (item: StashItem, text: string) => void;
  onContextMenu: (ev: MouseEvent<HTMLElement>, item: StashItem) => void;
  onFocusCard: (id: string) => void;
  /** When true, never load remote images (thumbnails/favicons/YouTube thumbs) — used by the vault for privacy. */
  hideRemoteMedia?: boolean;
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  const segments = splitHighlight(text, query);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.match ? <mark key={idx}>{seg.text}</mark> : seg.text,
      )}
    </>
  );
}

const BADGE_COLORS: Record<StashItem["type"], string> = {
  link: "#74c0fc",
  text: "#8ce99a",
  image: "#ff7eb6",
};

/** Neobrutalist timeline card for links, notes, and images. */
export function ItemCard({
  item,
  index,
  query,
  isSelecting,
  isSelected,
  animateIn,
  onToggleSelect,
  onStartSelect,
  onToggleCheckbox,
  onOpenDetail,
  onOpenLightbox,
  onSelectTag,
  onAction,
  onSetStatus,
  onQuickNote,
  onContextMenu,
  onFocusCard,
  hideRemoteMedia = false,
}: ItemCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(item.text || "");

  const swipe = useSwipe({
    disabled: isSelecting || Boolean(item.trashedAt),
    onSwipeRight: () => onAction("pin", item),
    onSwipeLeft: () => runWithExit("arch"),
  });

  const runWithExit = (action: "arch" | "del") => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onAction(action, item);
      return;
    }
    setExiting(true);
    window.setTimeout(() => {
      onAction(action, item);
    }, 220);
  };

  const site = item.siteName || (item.url ? getHostname(item.url) : "");
  const linkMeta =
    item.type === "link" && item.url ? detectLinkMeta(item.url) : null;
  const ytId = linkMeta?.ytId ?? null;
  const ytStart = linkMeta?.ytStart ?? null;
  const effectiveThumb = hideRemoteMedia
    ? undefined
    : (item.thumbnailUrl ??
      (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : undefined));
  const label = (item.title || item.text || site || "Saved item").slice(0, 90);

  const handleCardClick = (ev: MouseEvent<HTMLElement>) => {
    if (isSelecting) {
      onToggleSelect(item.id);
      return;
    }
    const target = ev.target as HTMLElement;
    if (
      target.closest("[data-a]") ||
      target.closest("[data-t]") ||
      target.closest(".card-chk")
    ) {
      return;
    }
    if (target.tagName === "IMG" && item.type === "image") {
      onOpenLightbox(item);
      return;
    }
    if (ev.shiftKey || ev.metaKey || ev.ctrlKey) {
      onStartSelect(item.id);
      return;
    }
    onOpenDetail(item);
  };

  const handleKeyDown = (ev: KeyboardEvent<HTMLElement>) => {
    const target = ev.target as HTMLElement;
    if (target.closest("button, a, input, textarea")) return;

    if (ev.key === "Enter") {
      ev.preventDefault();
      onOpenDetail(item);
    } else if (ev.key === " ") {
      ev.preventDefault();
      if (!isSelecting) onStartSelect(item.id);
      else onToggleSelect(item.id);
    } else if (ev.key === "p") {
      onAction("pin", item);
    } else if (ev.key === "a") {
      runWithExit("arch");
    } else if (ev.key === "e") {
      onAction("edit", item);
    } else if (ev.key === "Delete" || ev.key === "Backspace") {
      ev.preventDefault();
      onAction("del", item);
    }
  };

  const classNames = [
    "card",
    item.pinned ? "pin" : "",
    !item.read ? "unread" : "",
    isSelected ? "sel" : "",
    animateIn ? "in" : "",
    exiting ? "bye" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={classNames}
      style={
        animateIn
          ? { animationDelay: `${Math.min(index, 8) * 55}ms` }
          : undefined
      }
      data-id={item.id}
      tabIndex={0}
      aria-label={label}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      onFocus={() => onFocusCard(item.id)}
      onContextMenu={(ev) => {
        if (window.matchMedia("(hover: hover)").matches) {
          ev.preventDefault();
          onContextMenu(ev, item);
        }
      }}
      {...swipe}
    >
      <div className="row">
        {isSelecting && (
          <span
            className="badge"
            style={{ background: isSelected ? "var(--ac)" : "var(--card)" }}
          >
            {isSelected ? "✔" : "○"}
          </span>
        )}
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
        {ytStart !== null && (
          <span className="badge" style={{ background: "var(--ac)" }}>
            ⏱ {formatDuration(ytStart)}
          </span>
        )}
        {item.pending && (
          <span className="badge" style={{ background: "#ffa94d" }}>
            ⏳ queued
          </span>
        )}
        {item.snoozedUntil !== undefined && item.snoozedUntil > Date.now() && (
          <span className="badge" style={{ background: "#d0bfff" }}>
            ⏰ {new Date(item.snoozedUntil).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        )}
        {(() => {
          const statusMeta = ITEM_STATUS_LIST.find((s) => s.value === item.status);
          if (!statusMeta && !onSetStatus) return null;
          const nextStatus = (): ItemStatus | undefined => {
            if (!item.status) return ITEM_STATUS_LIST[0].value;
            const idx = ITEM_STATUS_LIST.findIndex((s) => s.value === item.status);
            return idx >= 0 && idx < ITEM_STATUS_LIST.length - 1
              ? ITEM_STATUS_LIST[idx + 1].value
              : undefined;
          };
          return (
            <button
              type="button"
              className="badge"
              data-a="status"
              data-tip="Cycle status (Shortlisted → Follow up → Done → Passed)"
              style={{
                background: statusMeta ? statusMeta.color : "var(--card)",
                cursor: "pointer",
                border: "2px solid var(--ink)",
                opacity: statusMeta ? 1 : 0.72,
              }}
              onClick={(ev) => {
                ev.stopPropagation();
                onSetStatus?.(item, nextStatus());
              }}
            >
              {statusMeta ? statusMeta.label : "+ Status"}
            </button>
          );
        })()}
        <span className="sp" />
        <span className="mut">{timeAgo(item.createdAt)}</span>
        {!item.trashedAt && !isSelecting && (
          <button
            type="button"
            className="btn"
            data-a="del"
            data-tip="Move to Trash"
            aria-label="Delete"
            style={{
              padding: "2px 6px",
              boxShadow: "none",
              marginLeft: "4px",
            }}
            onClick={() => onAction("del", item)}
          >
            <Trash2 size={13} strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>

      {item.type === "link" && (
        <>
          {linkMeta?.kind === "pdf" && !effectiveThumb ? (
            <div className="thumb thumb-rich pdf-thumb">
              <div className="pdf-sheet">
                <div className="pdf-sheet-top">
                  <span className="pdf-tag">PDF</span>
                  <span className="mut">{site}</span>
                </div>
                <div className="pdf-sheet-lines" aria-hidden="true">
                  <span style={{ width: "86%" }} />
                  <span style={{ width: "68%" }} />
                  <span style={{ width: "78%" }} />
                </div>
                <div className="pdf-sheet-cta">Click to view document →</div>
              </div>
            </div>
          ) : effectiveThumb && !thumbFailed ? (
            <div
              className="thumb thumb-rich"
              style={{ backgroundColor: colorForString(site || "?") }}
            >
              <img
                className="thumb-img"
                src={effectiveThumb}
                alt=""
                loading="lazy"
                onError={() => setThumbFailed(true)}
              />
              {ytId && (
                <span className="yt-play" aria-hidden="true">
                  ▶
                </span>
              )}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "9px 12px",
                marginBottom: "8px",
                border: "2px solid var(--ink)",
                borderRadius: "10px",
                background: `color-mix(in srgb, ${colorForString(site || "?")} 26%, var(--bg))`,
              }}
            >
              <span
                style={{
                  width: "26px",
                  height: "26px",
                  flex: "0 0 26px",
                  borderRadius: "7px",
                  border: "2px solid var(--ink)",
                  background: colorForString(site || "?"),
                  color: "#161616",
                  fontWeight: 800,
                  fontSize: "13px",
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                }}
              >
                {item.faviconUrl && !hideRemoteMedia && !faviconFailed ? (
                  <img
                    src={item.faviconUrl}
                    alt=""
                    style={{ width: "16px", height: "16px", objectFit: "contain" }}
                    onError={() => setFaviconFailed(true)}
                  />
                ) : (
                  (site || "?")[0].toUpperCase()
                )}
              </span>
              <span
                style={{
                  fontFamily: '"DM Mono", monospace',
                  fontSize: "12px",
                  fontWeight: 600,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {site}
              </span>
            </div>
          )}
          {item.loading ? (
            <>
              <div className="skel" />
              <div className="skel" style={{ width: "60%" }} />
            </>
          ) : (
            <div className="ttl">
              <Highlighted text={item.title || site || item.url || ""} query={query} />
            </div>
          )}
          <div className="dom dom-row">
            {item.faviconUrl && !hideRemoteMedia && !faviconFailed && (
              <img
                className="fav"
                src={item.faviconUrl}
                alt=""
                loading="lazy"
                onError={() => setFaviconFailed(true)}
              />
            )}
            <Highlighted text={site} query={query} />
          </div>
          {item.text ? (
            <div className="txt">
              <Highlighted text={item.text} query={query} />
            </div>
          ) : (
            item.description && (
              <div className="desc-snip">
                <Highlighted text={item.description} query={query} />
              </div>
            )
          )}
          {onQuickNote && !item.trashedAt && (
            editingNote ? (
              <form
                className="row"
                data-a="qnote"
                style={{ marginTop: "6px", gap: "6px" }}
                onClick={(ev) => ev.stopPropagation()}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  onQuickNote(item, noteDraft.trim());
                  setEditingNote(false);
                }}
              >
                <input
                  className="fld"
                  style={{ margin: 0, flex: 1, padding: "5px 8px", fontSize: "13px" }}
                  placeholder="Add a quick note…"
                  autoFocus
                  value={noteDraft}
                  onChange={(ev) => setNoteDraft(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Escape") {
                      setNoteDraft(item.text || "");
                      setEditingNote(false);
                    }
                  }}
                />
                <button type="submit" className="btn pri" style={{ padding: "5px 10px" }}>
                  Save
                </button>
              </form>
            ) : (
              <div style={{ marginTop: "6px" }}>
                <button
                  type="button"
                  className="tag"
                  data-a="qnote"
                  style={{
                    fontSize: "11px",
                    background: item.text ? "var(--ac)" : "var(--card)",
                    maxWidth: "100%",
                    textAlign: "left",
                  }}
                  title="Click to add or edit personal note"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setNoteDraft(item.text || "");
                    setEditingNote(true);
                  }}
                >
                  {item.text ? `📝 ${item.text}` : "+ Quick note"}
                </button>
              </div>
            )
          )}
        </>
      )}

      {item.type === "image" && (
        <>
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt={item.text || "Saved image"}
              loading="lazy"
            />
          )}
          {item.text && (
            <div>
              <Highlighted text={item.text} query={query} />
            </div>
          )}
        </>
      )}

      {item.type === "text" && (() => {
        const lines = item.text.split("\n");
        const isMultiline = lines.length > 1;
        const todoMatches = lines.map((l) => l.match(/^- \[( |x)\] (.*)/));
        const totalTodos = todoMatches.filter(Boolean).length;
        const doneTodos = todoMatches.filter((m) => m?.[1] === "x").length;

        if (!isMultiline && totalTodos === 0) {
          return (
            <div className="txt">
              <Highlighted text={item.text} query={query} />
            </div>
          );
        }

        return (
          <div className={`note-paper${totalTodos > 0 ? " has-todos" : ""}`}>
            {totalTodos > 0 && (
              <div className="todo-head">
                <span
                  className="todo-pill"
                  style={{
                    background:
                      doneTodos === totalTodos ? "#8ce99a" : "#ffd93d",
                  }}
                >
                  {doneTodos === totalTodos ? "✓ " : "☐ "}
                  {doneTodos}/{totalTodos} done
                </span>
              </div>
            )}
            <div className="note-lines">
              {lines.slice(0, 8).map((line, idx) => {
                const tm = todoMatches[idx];
                if (tm) {
                  const checked = tm[1] === "x";
                  return (
                    <label
                      key={idx}
                      className={`card-chk${checked ? " is-done" : ""}`}
                      onClick={(ev) => ev.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCheckbox(item, idx)}
                      />
                      <span>
                        <Highlighted text={tm[2]} query={query} />
                      </span>
                    </label>
                  );
                }
                if (idx === 0 && isMultiline && line.trim()) {
                  return (
                    <div key={idx} className="note-lead">
                      <Highlighted text={line} query={query} />
                    </div>
                  );
                }
                if (line.startsWith("- ")) {
                  return (
                    <div key={idx} className="note-bullet">
                      <span className="note-dot" aria-hidden="true">
                        •
                      </span>
                      <span>
                        <Highlighted text={line.slice(2)} query={query} />
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={idx} className="note-line">
                    {line ? (
                      <Highlighted text={line} query={query} />
                    ) : (
                      "\u00A0"
                    )}
                  </div>
                );
              })}
              {lines.length > 8 && (
                <div className="mut" style={{ marginTop: "2px" }}>
                  +{lines.length - 8} more lines…
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {item.tags.length > 0 && (
        <div className="tags">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="tag"
              style={{
                background: `color-mix(in srgb, ${colorForString(tag)} 42%, var(--card))`,
              }}
              data-t={tag}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelectTag(tag);
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {!isSelecting && (
        <div className="acts">
          {item.trashedAt ? (
            <>
              <button
                type="button"
                className="btn"
                data-a="restore"
                data-tip="Restore"
                aria-label="Restore"
                onClick={() => onAction("restore", item)}
              >
                <RotateCcw size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn"
                data-a="purge"
                data-tip="Delete forever"
                aria-label="Delete forever"
                onClick={() => onAction("purge", item)}
              >
                <Trash2 size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn act-copy"
                data-a="copy"
                data-tip="Copy to clipboard"
                aria-label="Copy"
                onClick={() => onAction("copy", item)}
              >
                <Copy size={14} strokeWidth={2.6} aria-hidden="true" />
                <span>Copy</span>
              </button>
              {item.type === "link" && (
                <button
                  type="button"
                  className="btn act-open"
                  data-a="open"
                  data-tip="Open link"
                  aria-label="Open"
                  onClick={() => onAction("open", item)}
                >
                  <ExternalLink size={14} strokeWidth={2.6} aria-hidden="true" />
                  <span>Open</span>
                </button>
              )}
              <span className="sp" />
              <button
                type="button"
                className="btn"
                data-a="read"
                data-tip={!item.read ? "Mark read" : "Mark unread"}
                aria-label={!item.read ? "Mark read" : "Mark unread"}
                onClick={() => onAction("read", item)}
              >
                {!item.read ? (
                  <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Circle size={15} strokeWidth={2.5} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="btn"
                data-a="pin"
                data-tip={item.pinned ? "Unpin" : "Pin"}
                aria-label={item.pinned ? "Unpin" : "Pin"}
                onClick={() => onAction("pin", item)}
              >
                <Star
                  size={15}
                  strokeWidth={2.5}
                  fill={item.pinned ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                className="btn"
                data-a="snooze"
                data-tip="Snooze / Remind me"
                aria-label="Snooze"
                onClick={() => onAction("snooze", item)}
              >
                <Clock size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn"
                data-a="arch"
                data-tip={item.archived ? "Restore" : "Archive"}
                aria-label={item.archived ? "Restore" : "Archive"}
                onClick={() => runWithExit("arch")}
              >
                {item.archived ? (
                  <ArchiveRestore size={15} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Archive size={15} strokeWidth={2.5} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="btn"
                data-a="edit"
                data-tip="Edit"
                aria-label="Edit"
                onClick={() => onAction("edit", item)}
              >
                <Pencil size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
