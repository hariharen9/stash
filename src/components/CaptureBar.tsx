import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { burstConfetti } from "../lib/confetti";

const PLACEHOLDERS = [
  "Paste a link…",
  "Type a note (Shift+↵ for todos, #tags inline)…",
  "Drop an image…",
  "Save anything for later…",
];

interface CaptureBarProps {
  inputRef: RefObject<HTMLInputElement>;
  imageStorageEnabled: boolean;
  imagesOwnerOnly?: boolean;
  existingTags: string[];
  activeProjectTag: string | null;
  onChangeProjectTag: (tag: string | null) => void;
  onCaptureText: (text: string) => void;
  onCaptureImages: (files: File[]) => void;
}

/** Persistent capture bar with instant 1-line save and expandable multi-line todo/tag composer. */
export function CaptureBar({
  inputRef,
  imageStorageEnabled,
  imagesOwnerOnly = false,
  existingTags,
  activeProjectTag,
  onChangeProjectTag,
  onCaptureText,
  onCaptureImages,
}: CaptureBarProps) {
  const [value, setValue] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [editingProject, setEditingProject] = useState(false);
  const [projectDraft, setProjectDraft] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.activeElement !== inputRef.current) {
        setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
      }
    }, 3200);
    return () => window.clearInterval(timer);
  }, [inputRef]);

  useEffect(() => {
    if (expanded) {
      textareaRef.current?.focus();
    }
  }, [expanded]);

  const submitValue = () => {
    if (!value.trim()) return;
    burstConfetti(submitBtnRef.current);
    onCaptureText(value);
    setValue("");
    setExpanded(false);
  };

  const handleSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    submitValue();
  };

  const handleInputKeyDown = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === "Enter" && ev.shiftKey) {
      ev.preventDefault();
      setValue((v) => (v ? `${v}\n` : ""));
      setExpanded(true);
    }
  };

  const handleTextareaKeyDown = (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
      ev.preventDefault();
      submitValue();
    }
  };

  const insertTodo = () => {
    if (!expanded) setExpanded(true);
    setValue((prev) => {
      const needsNewline = prev.length > 0 && !prev.endsWith("\n");
      return `${prev}${needsNewline ? "\n" : ""}- [ ] `;
    });
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const appendTag = (tag: string) => {
    setValue((prev) => {
      const token = `#${tag}`;
      if (new RegExp(`(^|\\s)${token}(\\s|$)`, "i").test(prev)) return prev;
      const needsSpace = prev.length > 0 && !/\s$/.test(prev);
      return `${prev}${needsSpace ? " " : ""}${token} `;
    });
    window.setTimeout(() => {
      if (expanded) textareaRef.current?.focus();
      else inputRef.current?.focus();
    }, 0);
  };

  return (
    <div className="cap" id="cp">
      <div className="cap-hint" style={{ flexWrap: "wrap", gap: "6px" }}>
        <b>Quick capture</b>
        {activeProjectTag ? (
          <button
            type="button"
            className="badge"
            style={{
              background: "var(--ac)",
              cursor: "pointer",
              border: "2px solid var(--ink)",
            }}
            title="Click to clear active project tag"
            onClick={() => onChangeProjectTag(null)}
          >
            📌 #{activeProjectTag} ×
          </button>
        ) : editingProject ? (
          <span className="row" style={{ gap: "4px" }}>
            <input
              className="fld"
              style={{ margin: 0, padding: "2px 8px", width: "130px", fontSize: "12px" }}
              placeholder="e.g. project, reading"
              autoFocus
              value={projectDraft}
              onChange={(ev) => setProjectDraft(ev.target.value)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter") {
                  ev.preventDefault();
                  const clean = projectDraft.trim().toLowerCase().replace(/^#/, "");
                  if (clean) onChangeProjectTag(clean);
                  setEditingProject(false);
                  setProjectDraft("");
                } else if (ev.key === "Escape") {
                  setEditingProject(false);
                }
              }}
              onBlur={() => {
                const clean = projectDraft.trim().toLowerCase().replace(/^#/, "");
                if (clean) onChangeProjectTag(clean);
                setEditingProject(false);
                setProjectDraft("");
              }}
            />
          </span>
        ) : (
          <button
            type="button"
            className="tag"
            style={{ fontSize: "11px", padding: "2px 8px", background: "var(--card)" }}
            title="Pin a project tag so every paste/share auto-tags with it"
            onClick={() => setEditingProject(true)}
          >
            📌 + Project tag
          </button>
        )}
        <span className="sp" />
        <span className="mut">
          Paste anywhere · #tags inline · Shift+↵ for multi-line · <kbd>N</kbd>
        </span>
      </div>
      <form onSubmit={handleSubmit}>
        {expanded ? (
          <textarea
            ref={textareaRef}
            className="cap-area"
            rows={4}
            placeholder={"Write a note, - [ ] todo list, or paste a link…\nAdd #tags anywhere (Ctrl/⌘ + ↵ to save)"}
            value={value}
            onChange={(ev) => setValue(ev.target.value)}
            onKeyDown={handleTextareaKeyDown}
          />
        ) : (
          <input
            ref={inputRef}
            id="in"
            placeholder={PLACEHOLDERS[placeholderIdx]}
            autoComplete="off"
            enterKeyHint="send"
            value={value}
            onChange={(ev) => setValue(ev.target.value)}
            onKeyDown={handleInputKeyDown}
          />
        )}
        <button
          type="button"
          className="btn"
          aria-label="Add image"
          title={
            imageStorageEnabled
              ? "Add image"
              : imagesOwnerOnly
                ? "Image uploads are owner-only on this hosted instance"
                : "Image storage is off in Settings"
          }
          style={{ display: "inline-grid", placeItems: "center" }}
          onClick={() => {
            if (!imageStorageEnabled) {
              onCaptureImages([]);
              return;
            }
            fileRef.current?.click();
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" stroke="none" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </button>
        <button ref={submitBtnRef} className="btn pri" type="submit">
          Save
        </button>
      </form>

      {expanded && (
        <div className="cap-tools">
          <button
            type="button"
            className="tag cap-tool-btn"
            onClick={insertTodo}
          >
            + ☐ Todo
          </button>
          {existingTags.slice(0, 8).map((t) => (
            <button
              key={t}
              type="button"
              className="tag cap-tool-btn"
              onClick={() => appendTag(t)}
            >
              +#{t}
            </button>
          ))}
          <span className="sp" />
          <button
            type="button"
            className="tag cap-tool-btn"
            onClick={() => setExpanded(false)}
          >
            Collapse
          </button>
          <span className="mut">Ctrl/⌘ + ↵ to save</span>
        </div>
      )}

      {!imageStorageEnabled && (
        <div className="cap-disabled">
          {imagesOwnerOnly
            ? "Image uploads are owner-only on this hosted instance — links and notes work freely."
            : "Images disabled in Settings — links and notes still work."}
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(ev) => {
          const files = [...(ev.target.files ?? [])];
          if (files.length > 0) onCaptureImages(files);
          ev.target.value = "";
        }}
      />
    </div>
  );
}
