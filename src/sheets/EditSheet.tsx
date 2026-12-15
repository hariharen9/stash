import { useState, type FormEvent } from "react";
import type { StashItem } from "../lib/types";

interface EditSheetProps {
  item: StashItem;
  existingTags: string[];
  onSave: (patch: { title?: string; text: string; tags: string[] }) => void;
  onCancel: () => void;
}

/** Edit sheet for item title, note text, and tags with existing-tag autocomplete. */
export function EditSheet({
  item,
  existingTags,
  onSave,
  onCancel,
}: EditSheetProps) {
  const [title, setTitle] = useState(item.title ?? "");
  const [text, setText] = useState(item.text ?? "");
  const [tagsInput, setTagsInput] = useState(item.tags.join(", "));

  const parsedTags = [
    ...new Set(
      tagsInput
        .split(",")
        .map((s) => s.trim().toLowerCase().replace(/^#/, ""))
        .filter(Boolean),
    ),
  ];

  const unusedSuggestions = existingTags.filter(
    (t) => !parsedTags.includes(t),
  );

  const handleSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    onSave({
      title: item.type === "link" ? title : undefined,
      text,
      tags: parsedTags,
    });
  };

  const addSuggestedTag = (tag: string) => {
    const next = [...parsedTags, tag];
    setTagsInput(next.join(", "));
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Edit {item.type === "text" ? "note" : item.type}</h2>
      {item.type === "link" && (
        <>
          <label htmlFor="edit-title">Title</label>
          <input
            id="edit-title"
            className="fld"
            value={title}
            onChange={(ev) => setTitle(ev.target.value)}
          />
        </>
      )}
      <div className="row" style={{ marginBottom: "4px" }}>
        <label htmlFor="edit-text">{item.type === "text" ? "Text" : "Note"}</label>
        <span className="sp" />
        <button
          type="button"
          className="tag"
          style={{ background: "none" }}
          onClick={() =>
            setText((prev) => {
              const nl = prev.length > 0 && !prev.endsWith("\n") ? "\n" : "";
              return `${prev}${nl}- [ ] `;
            })
          }
        >
          + ☐ Add todo
        </button>
      </div>
      <textarea
        id="edit-text"
        className="fld"
        rows={4}
        value={text}
        onChange={(ev) => setText(ev.target.value)}
      />
      <label htmlFor="edit-tags">Tags (comma separated)</label>
      <input
        id="edit-tags"
        className="fld"
        value={tagsInput}
        onChange={(ev) => setTagsInput(ev.target.value)}
      />
      {unusedSuggestions.length > 0 && (
        <div className="tag-suggest" aria-label="Tag suggestions">
          {unusedSuggestions.slice(0, 10).map((t) => (
            <button
              key={t}
              type="button"
              className="tag"
              style={{ background: "none" }}
              onClick={() => addSuggestedTag(t)}
            >
              + #{t}
            </button>
          ))}
        </div>
      )}
      <div className="row">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <span className="sp" />
        <button type="submit" className="btn pri">
          Save changes
        </button>
      </div>
    </form>
  );
}
