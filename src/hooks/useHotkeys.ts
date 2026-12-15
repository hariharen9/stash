import { useEffect } from "react";

export interface UseHotkeysOptions {
  hasOpenSheet: boolean;
  hasContextMenu: boolean;
  hasSelection: boolean;
  hasQuery: boolean;
  onOpenPalette: () => void;
  onCloseSheet: () => void;
  onCloseContextMenu: () => void;
  onClearSelection: () => void;
  onClearQuery: () => void;
  onFocusSearch: () => void;
  onFocusCapture: () => void;
  onFocusNextCard: () => void;
  onFocusPrevCard: () => void;
  onOpenHelp: () => void;
}

/** Register global keyboard shortcuts matching the Stash mock. */
export function useHotkeys(opts: UseHotkeysOptions) {
  useEffect(() => {
    const handleKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        opts.onOpenPalette();
        return;
      }

      if (ev.key === "Escape") {
        if (opts.hasOpenSheet) return opts.onCloseSheet();
        if (opts.hasContextMenu) return opts.onCloseContextMenu();
        if (opts.hasSelection) return opts.onClearSelection();
        if (opts.hasQuery) return opts.onClearQuery();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        return;
      }

      const target = ev.target as HTMLElement | null;
      if (target?.closest("input, textarea") || ev.metaKey || ev.ctrlKey) {
        return;
      }
      if (opts.hasOpenSheet) return;

      if (ev.key === "/") {
        ev.preventDefault();
        opts.onFocusSearch();
      } else if (ev.key === "n") {
        ev.preventDefault();
        opts.onFocusCapture();
      } else if (ev.key === "j") {
        ev.preventDefault();
        opts.onFocusNextCard();
      } else if (ev.key === "k") {
        ev.preventDefault();
        opts.onFocusPrevCard();
      } else if (ev.key === "?") {
        opts.onOpenHelp();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [opts]);
}
