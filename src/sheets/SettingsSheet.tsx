import {
  Check,
  Command,
  Copy,
  Database,
  LogOut,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { ACCENT_PALETTE, type StashSettings } from "../lib/types";

interface SettingsSheetProps {
  settings: StashSettings;
  isOwner: boolean;
  hasSampleItems: boolean;
  onUpdate: (patch: Partial<StashSettings>) => void;
  onOpenPalette: () => void;
  onCopyExport: () => void;
  onLoadSamples: () => void;
  onUnloadSamples: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

/** Redesigned neobrutalist Settings modal with grouped cards and clear actions. */
export function SettingsSheet({
  settings,
  isOwner,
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
    <div className="set-wrap">
      <div className="set-head">
        <h2>Settings</h2>
        <span className="mut">Personalize your Stash</span>
      </div>

      <section className="set-card">
        <div className="set-sec-ttl">Appearance</div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Theme</div>
            <div className="set-sub">Light, dark, or match OS</div>
          </div>
          <div className="set-seg">
            {(
              [
                ["auto", "Auto", Monitor],
                ["light", "Light", Sun],
                ["dark", "Dark", Moon],
              ] as const
            ).map(([val, label, Icon]) => (
              <button
                key={val}
                type="button"
                className={`btn icon-btn set-seg-btn${settings.theme === val ? " pri" : ""}`}
                onClick={() => onUpdate({ theme: val })}
              >
                <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Accent color</div>
            <div className="set-sub">Highlights, buttons & badges</div>
          </div>
          <div className="row" style={{ gap: "8px" }}>
            {ACCENT_PALETTE.map((color, idx) => {
              const active = settings.accent === idx;
              return (
                <button
                  key={color}
                  type="button"
                  className="btn set-swatch"
                  aria-label={`Accent ${idx + 1}`}
                  style={{
                    background: color,
                    color: "#161616",
                    transform: active ? "translate(-1px, -1px)" : undefined,
                  }}
                  onClick={() => onUpdate({ accent: idx })}
                >
                  {active && (
                    <Check size={16} strokeWidth={3} aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="set-card">
        <div className="set-sec-ttl">Library & Capture</div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Density</div>
            <div className="set-sub">Card padding & spacing</div>
          </div>
          <div className="set-seg">
            <button
              type="button"
              className={`btn set-seg-btn${settings.defaultView === "list" ? " pri" : ""}`}
              onClick={() => onUpdate({ defaultView: "list" })}
            >
              Comfortable
            </button>
            <button
              type="button"
              className={`btn set-seg-btn${settings.defaultView === "grid" ? " pri" : ""}`}
              onClick={() => onUpdate({ defaultView: "grid" })}
            >
              Compact
            </button>
          </div>
        </div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Default sort</div>
            <div className="set-sub">Pinned items always stay first</div>
          </div>
          <div className="set-seg">
            {(
              [
                ["new", "Newest"],
                ["old", "Oldest"],
                ["az", "A–Z"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`btn set-seg-btn${settings.sort === val ? " pri" : ""}`}
                onClick={() => onUpdate({ sort: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Image storage</div>
            <div className="set-sub">
              {isOwner
                ? "Resize ≤ 1600 px WebP to Convex"
                : "Owner-only on this hosted instance"}
            </div>
          </div>
          <div className="set-seg">
            <button
              type="button"
              className={`btn set-seg-btn${isOwner && settings.imageStorageEnabled ? " pri" : ""}`}
              disabled={!isOwner}
              onClick={() => onUpdate({ imageStorageEnabled: true })}
            >
              On
            </button>
            <button
              type="button"
              className={`btn set-seg-btn${!isOwner || !settings.imageStorageEnabled ? " pri" : ""}`}
              disabled={!isOwner}
              onClick={() => onUpdate({ imageStorageEnabled: false })}
            >
              Off
            </button>
          </div>
        </div>
      </section>

      <section className="set-card">
        <div className="set-sec-ttl">Data & Tools</div>
        <div className="set-tools-grid">
          <button
            type="button"
            className="btn icon-btn"
            onClick={onCopyExport}
          >
            <Copy size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Copy JSON export</span>
          </button>

          {hasSampleItems ? (
            <button
              type="button"
              className="btn icon-btn"
              onClick={onUnloadSamples}
            >
              <Trash2 size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>Unload sample items</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn icon-btn"
              onClick={onLoadSamples}
            >
              <Sparkles size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>Load sample items</span>
            </button>
          )}

          <button
            type="button"
            className="btn icon-btn"
            onClick={() => {
              onClose();
              onOpenPalette();
            }}
          >
            <Command size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Command palette</span>
          </button>

          <button
            type="button"
            className="btn icon-btn"
            onClick={() => onUpdate({ onboardingSeen: false })}
          >
            <Database size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Show welcome guide</span>
          </button>
        </div>
      </section>

      <div className="set-note">
        📲 Installed Android PWAs support system Share Target; iOS Safari uses
        Add to Home Screen + Paste.
      </div>

      <div className="set-foot">
        <button
          type="button"
          className="btn icon-btn"
          style={{ background: "#ffc9c9", color: "#161616" }}
          onClick={onSignOut}
        >
          <LogOut size={15} strokeWidth={2.5} aria-hidden="true" />
          <span>Sign out</span>
        </button>
        <span className="sp" />
        <button type="button" className="btn pri" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
