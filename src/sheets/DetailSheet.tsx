import type { StashItem } from "../lib/types";

interface DetailSheetProps {
  item: StashItem;
  onToggleCheckbox: (item: StashItem, lineIndex: number) => void;
  onEdit: (item: StashItem) => void;
  onSelectTag: (tag: string) => void;
  onClose: () => void;
}

const BADGE_COLORS: Record<StashItem["type"], string> = {
  link: "#74c0fc",
  text: "#8ce99a",
  image: "#ff7eb6",
};

/** Full item detail drawer/sheet with tappable - [ ] checklists. */
export function DetailSheet({
  item,
  onToggleCheckbox,
  onEdit,
  onSelectTag,
  onClose,
}: DetailSheetProps) {
  const lines = (item.text || "").split("\n");

  return (
    <>
      <div className="row">
        <span
          className="badge"
          style={{ background: BADGE_COLORS[item.type] }}
        >
          {item.type === "text" ? "note" : item.type}
        </span>
        <span className="sp" />
        <span className="mut">
          {new Date(item.createdAt).toLocaleString()}
        </span>
      </div>

      {item.type === "image" && item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.text || "Saved image"}
          style={{
            width: "100%",
            border: "3px solid var(--ink)",
            borderRadius: "10px",
            margin: "8px 0",
          }}
        />
      )}

      {item.title && <h2 style={{ marginTop: "8px" }}>{item.title}</h2>}

      {item.url && (
        <p className="dom">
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

      {item.description && (
        <p className="mut" style={{ fontSize: "13px" }}>
          {item.description}
        </p>
      )}

      {item.text && (
        <div style={{ margin: "8px 0" }}>
          {lines.map((line, idx) => {
            const m = line.match(/^- \[( |x)\] (.*)/);
            if (m) {
              const checked = m[1] === "x";
              return (
                <label
                  key={idx}
                  className="row"
                  style={{ margin: "4px 0", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCheckbox(item, idx)}
                  />
                  <span
                    style={
                      checked
                        ? { textDecoration: "line-through", opacity: 0.7 }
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

      {item.tags.length > 0 && (
        <div className="tags" style={{ marginTop: "8px" }}>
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

      <div className="row" style={{ marginTop: "14px" }}>
        <button type="button" className="btn" onClick={() => onEdit(item)}>
          Edit
        </button>
        <span className="sp" />
        <button type="button" className="btn pri" onClick={onClose}>
          Close
        </button>
      </div>
    </>
  );
}
