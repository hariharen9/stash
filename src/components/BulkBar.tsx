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
          className="btn"
          aria-label="Pin selected"
          title="Pin"
          onClick={onPin}
        >
          ★
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Archive selected"
          title="Archive"
          onClick={onArchive}
        >
          ▣
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Tag selected"
          title="Add tag"
          onClick={onTag}
        >
          #
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Delete selected"
          title="Delete"
          onClick={onDelete}
        >
          ✕
        </button>
        <button type="button" className="btn pri" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
