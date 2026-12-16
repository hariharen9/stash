import { useEffect, useRef } from "react";
import type { StashItem } from "../lib/types";
import type { CardAction } from "./ItemCard";

interface ContextMenuProps {
  item: StashItem | null;
  x: number;
  y: number;
  onAction: (action: CardAction | "select", item: StashItem) => void;
  onClose: () => void;
}

/** Desktop right-click context menu for item actions. */
export function ContextMenu({
  item,
  x,
  y,
  onAction,
  onClose,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    const onDocClick = (ev: MouseEvent) => {
      if (!menuRef.current?.contains(ev.target as Node)) {
        onClose();
      }
    };
    const onScroll = () => onClose();
    window.addEventListener("click", onDocClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("click", onDocClick, true);
      window.removeEventListener("scroll", onScroll);
    };
  }, [item, onClose]);

  if (!item) return null;

  const rows: Array<[CardAction, string, string, string?]> = item.trashedAt
    ? [
        ["restore", "↺", "Restore"],
        ["purge", "✕", "Delete forever"],
      ]
    : [
        ["copy", "⧉", "Copy"],
        ...(item.type === "link"
          ? ([["open", "↗", "Open link", "↵"]] as Array<
              [CardAction, string, string, string?]
            >)
          : []),
        ["read", !item.read ? "✓" : "○", !item.read ? "Mark read" : "Mark unread"],
        ["pin", item.pinned ? "★" : "☆", item.pinned ? "Unpin" : "Pin", "P"],
        [
          "snooze",
          "⏰",
          item.snoozedUntil && item.snoozedUntil > Date.now()
            ? "Change / Unsnooze"
            : "Snooze",
        ],
        ["arch", "▣", item.archived ? "Restore" : "Archive", "A"],
        ["edit", "✎", "Edit", "E"],
        ["del", "✕", "Delete", "⌫"],
      ];

  const left = Math.min(x, Math.max(8, window.innerWidth - 236));
  const top = Math.min(y, Math.max(8, window.innerHeight - 320));

  return (
    <div
      ref={menuRef}
      className="ctx on"
      role="menu"
      aria-label="Item actions"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      {rows.map(([action, icon, label, key]) => (
        <button
          key={action}
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onAction(action, item);
          }}
        >
          <span>{icon}</span>
          <span>{label}</span>
          {key && <span className="key">{key}</span>}
        </button>
      ))}
      <div className="sep" />
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onAction("select", item);
        }}
      >
        <span>☑</span>
        <span>Select</span>
        <span className="key">⇧</span>
      </button>
    </div>
  );
}
