import { timeAgo } from "../lib/group";
import type { StashItem } from "../lib/types";

interface ResurfaceCardProps {
  item: StashItem;
  onOpen: (item: StashItem) => void;
  onDismiss: () => void;
}

/** Daily resurface card showing an item saved over 24 hours ago. */
export function ResurfaceCard({ item, onOpen, onDismiss }: ResurfaceCardProps) {
  const heading = item.title || item.text.slice(0, 70) || item.siteName || "Saved item";

  return (
    <div
      className="card"
      style={{
        background: "var(--ac)",
        color: "var(--on)",
        marginBottom: "6px",
        transform: "rotate(-1deg)",
      }}
    >
      <div className="mut" style={{ color: "inherit" }}>
        From your stash, saved {timeAgo(item.createdAt)} ago
      </div>
      <div className="ttl">{heading}</div>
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
