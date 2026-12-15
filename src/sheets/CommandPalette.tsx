import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export interface PaletteCommand {
  label: string;
  run: () => void;
}

interface CommandPaletteProps {
  commands: PaletteCommand[];
  onClose: () => void;
}

/** Keyboard-driven command palette (Ctrl/Cmd+K). */
export function CommandPalette({ commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const q = query.toLowerCase();
  const filtered = commands
    .filter((c) => c.label.toLowerCase().includes(q))
    .slice(0, 8);

  const clampedIndex = Math.max(0, Math.min(activeIndex, filtered.length - 1));

  const handleKeyDown = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (ev.key === "Enter" && filtered[clampedIndex]) {
      ev.preventDefault();
      onClose();
      filtered[clampedIndex].run();
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        className="fld"
        placeholder="Type a command…"
        autoComplete="off"
        value={query}
        onChange={(ev) => {
          setQuery(ev.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <div>
        {filtered.length > 0 ? (
          filtered.map((cmd, idx) => (
            <button
              key={cmd.label}
              type="button"
              className={`btn${idx === clampedIndex ? " on" : ""}`}
              style={{ width: "100%", textAlign: "left", margin: "4px 0" }}
              onClick={() => {
                onClose();
                cmd.run();
              }}
            >
              {cmd.label}
            </button>
          ))
        ) : (
          <p className="mut">No matching command.</p>
        )}
      </div>
    </>
  );
}
