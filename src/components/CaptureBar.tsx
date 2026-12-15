import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { burstConfetti } from "../lib/confetti";

const PLACEHOLDERS = [
  "Paste a link…",
  "Type a quick note…",
  "Drop an image…",
  "Save anything for later…",
];

interface CaptureBarProps {
  inputRef: RefObject<HTMLInputElement>;
  imageStorageEnabled: boolean;
  onCaptureText: (text: string) => void;
  onCaptureImages: (files: File[]) => void;
}

/** Persistent capture bar (bottom on mobile, sticky top on desktop). */
export function CaptureBar({
  inputRef,
  imageStorageEnabled,
  onCaptureText,
  onCaptureImages,
}: CaptureBarProps) {
  const [value, setValue] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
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

  const handleSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!value.trim()) return;
    burstConfetti(submitBtnRef.current);
    onCaptureText(value);
    setValue("");
  };

  return (
    <div className="cap" id="cp">
      <div className="cap-hint">
        <b>Quick capture</b>
        <span className="mut">
          Paste anywhere · drop files · <kbd>N</kbd>
        </span>
      </div>
      <form onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          id="in"
          placeholder={PLACEHOLDERS[placeholderIdx]}
          autoComplete="off"
          enterKeyHint="send"
          value={value}
          onChange={(ev) => setValue(ev.target.value)}
        />
        <button
          type="button"
          className="btn"
          aria-label="Add image"
          title={
            imageStorageEnabled
              ? "Add image"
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
      {!imageStorageEnabled && (
        <div className="cap-disabled">
          Images disabled in Settings — links and notes still work.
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
