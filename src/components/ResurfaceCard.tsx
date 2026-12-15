import { timeAgo } from "../lib/group";
import type { StashItem } from "../lib/types";

interface ResurfaceCardProps {
  item: StashItem;
  onOpen: (item: StashItem) => void;
  onDismiss: () => void;
}

/** Daily resurface card showing an item saved over 24 hours ago. */
export function ResurfaceCard({ item, onOpen, onDismiss }: ResurfaceCardProps) {
  const heading =
    item.title || item.text || item.siteName || "Saved item";

  return (
    <div className="card resurface">
      <div className="row">
        <span className="badge" style={{ background: "var(--card)" }}>
          ✨ From your stash
        </span>
        <span className="sp" />
        <span className="mut" style={{ color: "inherit", opacity: 0.8 }}>
          saved {timeAgo(item.createdAt)} ago
        </span>
      </div>
      <div className="resurface-ttl">{heading}</div>
      <div className="row">
        <button type="button" className="btn" onClick={() => onOpen(item)}>
          Open
        </button>
        <button type="button" className="btn" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
