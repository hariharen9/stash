import { Archive, Hash, Star, Trash2 } from "lucide-react";

interface BulkBarProps {
  selectedCount: number;
  onPin: () => void;
  onArchive: () => void;
  onTag: () => void;
  onDelete: () => void;
  onDone: () => void;
}

/** Bulk action bar shown in place of CaptureBar when selection mode is active. */
export function BulkBar({
  selectedCount,
  onPin,
  onArchive,
  onTag,
  onDelete,
  onDone,
}: BulkBarProps) {
  return (
    <div className="cap" id="bulk">
      <div className="row bulk-row">
        <b>{selectedCount} selected</b>
        <span className="sp" />
        <button
          type="button"
          className="btn icon-btn"
          aria-label="Pin selected"
          title="Pin"
          onClick={onPin}
        >
          <Star size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn icon-btn"
          aria-label="Archive selected"
          title="Archive"
          onClick={onArchive}
        >
          <Archive size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn icon-btn"
          aria-label="Tag selected"
          title="Add tag"
          onClick={onTag}
        >
          <Hash size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="btn icon-btn"
          aria-label="Delete selected"
          title="Delete"
          onClick={onDelete}
        >
          <Trash2 size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
        <button type="button" className="btn pri" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
