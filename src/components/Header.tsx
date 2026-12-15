import { useEffect, useRef, type RefObject } from "react";
import { ConnectionDot } from "./ConnectionDot";
import { SearchBar } from "./SearchBar";

interface HeaderProps {
  isOnline: boolean;
  queuedCount: number;
  searchRef: RefObject<HTMLInputElement>;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onToggleOffline: () => void;
  onOpenPalette: () => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
}

/** Sticky neobrutalist header with logo, status dot, action buttons, and search. */
export function Header({
  isOnline,
  queuedCount,
  searchRef,
  searchValue,
  onSearchChange,
  onToggleOffline,
  onOpenPalette,
  onCycleTheme,
  onOpenSettings,
}: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const sync = () => {
      document.documentElement.style.setProperty("--head", `${el.offsetHeight}px`);
    };
    sync();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(sync);
      ro.observe(el);
      return () => ro.disconnect();
    }
    globalThis.addEventListener("resize", sync);
    return () => globalThis.removeEventListener("resize", sync);
  }, []);

  return (
    <header ref={headerRef}>
      <div className="head-in">
        <div className="row topbar">
          <span className="logo">Stash</span>
          <span className="sp" />
          <div className="actions">
            <ConnectionDot
              isOnline={isOnline}
              queuedCount={queuedCount}
              onToggle={onToggleOffline}
            />
            <button
              type="button"
              className="btn"
              aria-label="Command palette"
              title="Command palette (Ctrl/⌘ K)"
              onClick={onOpenPalette}
            >
              ⌘
            </button>
            <button
              type="button"
              className="btn"
              aria-label="Switch theme"
              title="Theme: auto → light → dark"
              onClick={onCycleTheme}
            >
              ◐
            </button>
            <button
              type="button"
              className="btn"
              aria-label="Settings"
              title="Settings"
              onClick={onOpenSettings}
            >
              ⚙
            </button>
          </div>
        </div>
        <SearchBar
          inputRef={searchRef}
          value={searchValue}
          onChange={onSearchChange}
        />
      </div>
    </header>
  );
}
