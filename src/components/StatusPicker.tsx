import { useEffect, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { ITEM_STATUS_LIST, type ItemStatus } from "../lib/types";

interface StatusPickerProps {
  value?: ItemStatus;
  onChange: (status: ItemStatus | undefined) => void;
}

/** Custom neobrutalist status dropdown with viewport-safe fixed positioning. */
export function StatusPicker({ value, onChange }: StatusPickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuHeight = 200;
      const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
      setPos({
        top: openUp ? Math.max(8, rect.top - menuHeight) : rect.bottom + 6,
        left: Math.min(rect.left, Math.max(8, window.innerWidth - 176)),
      });
    }
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onDocClick = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (
        !btnRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setOpen(false);
    };
    const onScroll = () => setOpen(false);

    window.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [open]);

  const current = ITEM_STATUS_LIST.find((s) => s.value === value);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="btn icon-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        style={{
          padding: "5px 10px",
          fontSize: "12px",
          fontWeight: 700,
          background: current ? current.color : "var(--card)",
          color: current ? "#161616" : "var(--ink)",
          whiteSpace: "nowrap",
        }}
        onClick={toggleOpen}
      >
        <span>{current ? current.label : "Set status"}</span>
        <ChevronDown size={13} strokeWidth={2.6} aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="listbox"
          aria-label="Choose status"
          style={{
            position: "fixed",
            top: `${pos.top}px`,
            left: `${pos.left}px`,
            zIndex: 120,
            minWidth: "164px",
            padding: "6px",
            background: "var(--card)",
            border: "2.5px solid var(--ink)",
            borderRadius: "12px",
            boxShadow: "4px 4px 0 var(--ink)",
            display: "grid",
            gap: "4px",
          }}
        >
          {ITEM_STATUS_LIST.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                className="btn"
                style={{
                  justifyContent: "flex-start",
                  textAlign: "left",
                  padding: "6px 10px",
                  fontSize: "12px",
                  fontWeight: active ? 800 : 600,
                  background: active ? opt.color : "var(--bg)",
                  color: active ? "#161616" : "var(--ink)",
                  boxShadow: "none",
                }}
                onClick={() => {
                  onChange(active ? undefined : opt.value);
                  setOpen(false);
                }}
              >
                {opt.label}
              </button>
            );
          })}
          {value && (
            <button
              type="button"
              className="btn icon-btn"
              style={{
                justifyContent: "flex-start",
                padding: "5px 10px",
                fontSize: "12px",
                background: "transparent",
                boxShadow: "none",
                opacity: 0.8,
              }}
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
            >
              <X size={12} strokeWidth={2.6} aria-hidden="true" />
              <span>Clear status</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
