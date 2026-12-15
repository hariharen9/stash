import type { ReactNode } from "react";

interface SheetProps {
  open: boolean;
  variant?: "modal" | "drawer" | "pal";
  onClose: () => void;
  children: ReactNode;
}

/** Reusable bottom-sheet / modal / right-drawer / command-palette container. */
export function Sheet({
  open,
  variant = "modal",
  onClose,
  children,
}: SheetProps) {
  if (!open) return null;

  const cls =
    variant === "drawer"
      ? "sb on drawer"
      : variant === "pal"
        ? "sb on pal"
        : "sb on";

  return (
    <div
      className={cls}
      role="dialog"
      aria-modal="true"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="sheet">
        <div className="sheet-x">
          <button
            type="button"
            className="btn x"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
