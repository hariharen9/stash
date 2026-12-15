import { ACCENT_PALETTE, type StashSettings } from "../lib/types";

interface SettingsSheetProps {
  settings: StashSettings;
  hasSampleItems: boolean;
  onUpdate: (patch: Partial<StashSettings>) => void;
  onOpenPalette: () => void;
  onCopyExport: () => void;
  onLoadSamples: () => void;
  onUnloadSamples: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

/** Settings sheet for theme, accent, density, sort, image storage, export, sample data, and sign out. */
export function SettingsSheet({
  settings,
  hasSampleItems,
  onUpdate,
  onOpenPalette,
  onCopyExport,
  onLoadSamples,
  onUnloadSamples,
  onSignOut,
  onClose,
}: SettingsSheetProps) {
  return (
    <>
      <h2>Settings</h2>

      <div className="tog">
        <span>Theme</span>
        <span className="row">
          {(["auto", "light", "dark"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`btn${settings.theme === t ? " pri" : ""}`}
              onClick={() => onUpdate({ theme: t })}
            >
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </span>
      </div>

      <div className="tog">
        <span>Accent</span>
        <span className="row">
          {ACCENT_PALETTE.map((color, idx) => (
            <button
              key={color}
              type="button"
              className="btn"
              aria-label={`Accent ${idx + 1}`}
              style={{
                background: color,
                width: "32px",
                height: "32px",
                padding: 0,
                outline:
                  settings.accent === idx ? "3px solid var(--ink)" : undefined,
                outlineOffset: settings.accent === idx ? "2px" : undefined,
              }}
              onClick={() => onUpdate({ accent: idx })}
            />
          ))}
        </span>
      </div>

      <div className="tog">
        <span>Density</span>
        <span className="row">
          <button
            type="button"
            className={`btn${settings.defaultView === "list" ? " pri" : ""}`}
            onClick={() => onUpdate({ defaultView: "list" })}
          >
            Comfortable
          </button>
          <button
            type="button"
            className={`btn${settings.defaultView === "grid" ? " pri" : ""}`}
            onClick={() => onUpdate({ defaultView: "grid" })}
          >
            Compact
          </button>
        </span>
      </div>

      <div className="tog">
        <span>Sort</span>
        <span className="row">
          <button
            type="button"
            className={`btn${settings.sort === "new" ? " pri" : ""}`}
            onClick={() => onUpdate({ sort: "new" })}
          >
            New
          </button>
          <button
            type="button"
            className={`btn${settings.sort === "old" ? " pri" : ""}`}
            onClick={() => onUpdate({ sort: "old" })}
          >
            Old
          </button>
          <button
            type="button"
            className={`btn${settings.sort === "az" ? " pri" : ""}`}
            onClick={() => onUpdate({ sort: "az" })}
          >
            A–Z
          </button>
        </span>
      </div>

      <div className="tog">
        <span>Image storage</span>
        <span className="row">
          <button
            type="button"
            className={`btn${settings.imageStorageEnabled ? " pri" : ""}`}
            onClick={() => onUpdate({ imageStorageEnabled: true })}
          >
            On
          </button>
          <button
            type="button"
            className={`btn${!settings.imageStorageEnabled ? " pri" : ""}`}
            onClick={() => onUpdate({ imageStorageEnabled: false })}
          >
            Off
          </button>
        </span>
      </div>

      <p className="mut" style={{ marginTop: "12px" }}>
        PWA share target works on Android Chrome for installed PWAs (iOS Safari
        does not support Web Share Target yet).
      </p>

      <div className="row" style={{ flexWrap: "wrap", marginTop: "12px" }}>
        <button
          type="button"
          className="btn"
          onClick={() => {
            onClose();
            onOpenPalette();
          }}
        >
          ⌘ Commands
        </button>
        <button type="button" className="btn" onClick={onCopyExport}>
          Copy export
        </button>
        {hasSampleItems ? (
          <button type="button" className="btn" onClick={onUnloadSamples}>
            Unload sample items
          </button>
        ) : (
          <button type="button" className="btn" onClick={onLoadSamples}>
            Load sample items
          </button>
        )}
        <button type="button" className="btn" onClick={onSignOut}>
          Sign out
        </button>
        <span className="sp" />
        <button type="button" className="btn pri" onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}
