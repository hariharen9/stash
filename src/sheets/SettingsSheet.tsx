import { useState } from "react";
import {
  Check,
  Command,
  Database,
  Download,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ACCENT_PALETTE, type StashSettings } from "../lib/types";

interface SettingsSheetProps {
  settings: StashSettings;
  isOwner: boolean;
  hasSampleItems: boolean;
  onUpdate: (patch: Partial<StashSettings>) => void;
  onOpenPalette: () => void;
  onOpenImportExport: (tab: "import" | "export") => void;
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
  onOpenImportExport,
  onLoadSamples,
  onUnloadSamples,
  onSignOut,
  onClose,
}: SettingsSheetProps) {
  const [ruleDomain, setRuleDomain] = useState("");
  const [ruleTag, setRuleTag] = useState("");
  const [kwText, setKwText] = useState("");
  const [kwTag, setKwTag] = useState("");

  const addKeywordRule = () => {
    const cleanKw = kwText.trim().toLowerCase();
    const cleanTag = kwTag.trim().toLowerCase().replace(/^#/, "");
    if (!cleanKw || !cleanTag) return;
    const next = [
      ...settings.keywordTagRules.filter((r) => r.keyword !== cleanKw),
      { keyword: cleanKw, tag: cleanTag },
    ];
    onUpdate({ keywordTagRules: next });
    setKwText("");
    setKwTag("");
  };

  const addDomainRule = () => {
    const cleanDomain = ruleDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
    const cleanTag = ruleTag.trim().toLowerCase().replace(/^#/, "");
    if (!cleanDomain || !cleanTag) return;
    const next = [
      ...settings.domainTagRules.filter((r) => r.domain !== cleanDomain),
      { domain: cleanDomain, tag: cleanTag },
    ];
    onUpdate({ domainTagRules: next });
    setRuleDomain("");
    setRuleTag("");
  };

  return (
    <div className="set-wrap">
      <div className="set-head">
        <h2>Settings</h2>
        <span className="mut">Personalize your Stash</span>
      </div>

      <div className="set-cols">
        <div className="set-col">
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
            <div className="set-sub">Presets or custom hex color</div>
          </div>
          <div className="row" style={{ gap: "8px", flexWrap: "wrap", justifyContent: "flex-end", maxWidth: "280px" }}>
            {ACCENT_PALETTE.map((color, idx) => {
              const active = !settings.customAccent && settings.accent === idx;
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
                  onClick={() => onUpdate({ accent: idx, customAccent: "" })}
                >
                  {active && (
                    <Check size={16} strokeWidth={3} aria-hidden="true" />
                  )}
                </button>
              );
            })}
            <label
              className="btn set-swatch"
              title="Pick custom accent color"
              style={{
                background: settings.customAccent || "conic-gradient(#ffd93d, #ff7eb6, #74c0fc, #8ce99a, #ffa94d, #ffd93d)",
                position: "relative",
                overflow: "hidden",
                cursor: "pointer",
              }}
            >
              <input
                type="color"
                aria-label="Custom accent color"
                value={
                  settings.customAccent && /^#[0-9a-f]{6}$/i.test(settings.customAccent)
                    ? settings.customAccent
                    : (ACCENT_PALETTE[settings.accent] ?? ACCENT_PALETTE[0])
                }
                onChange={(ev) => onUpdate({ customAccent: ev.target.value })}
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: 0,
                  width: "100%",
                  height: "100%",
                  cursor: "pointer",
                }}
              />
              {settings.customAccent && (
                <Check size={16} strokeWidth={3} aria-hidden="true" />
              )}
            </label>
          </div>
        </div>
      </section>

      <section className="set-card">
        <div className="set-sec-ttl">Data & Tools</div>
        <div className="set-tools-grid">
          <button
            type="button"
            className="btn icon-btn"
            onClick={() => {
              onClose();
              onOpenImportExport("import");
            }}
          >
            <Upload size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Import bookmarks</span>
          </button>

          <button
            type="button"
            className="btn icon-btn"
            onClick={() => {
              onClose();
              onOpenImportExport("export");
            }}
          >
            <Download size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>Export library</span>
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
        </div>

        <div className="set-col">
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

        <div className="set-row">
          <div>
            <div className="set-lbl">Daily resurface card</div>
            <div className="set-sub">
              Show a “From your stash” card for saves older than 7 days
            </div>
          </div>
          <div className="set-seg">
            <button
              type="button"
              className={`btn set-seg-btn${settings.resurfaceEnabled ? " pri" : ""}`}
              onClick={() => onUpdate({ resurfaceEnabled: true })}
            >
              On
            </button>
            <button
              type="button"
              className={`btn set-seg-btn${!settings.resurfaceEnabled ? " pri" : ""}`}
              onClick={() => onUpdate({ resurfaceEnabled: false })}
            >
              Off
            </button>
          </div>
        </div>

        <div className="set-row">
          <div>
            <div className="set-lbl">Auto-tagging</div>
            <div className="set-sub">
              Auto-tag YouTube, GitHub, PDF & custom domains
            </div>
          </div>
          <div className="set-seg">
            <button
              type="button"
              className={`btn set-seg-btn${settings.autoTagEnabled ? " pri" : ""}`}
              onClick={() => onUpdate({ autoTagEnabled: true })}
            >
              On
            </button>
            <button
              type="button"
              className={`btn set-seg-btn${!settings.autoTagEnabled ? " pri" : ""}`}
              onClick={() => onUpdate({ autoTagEnabled: false })}
            >
              Off
            </button>
          </div>
        </div>

        {settings.autoTagEnabled && (
          <div style={{ marginTop: "10px", display: "grid", gap: "8px" }}>
            <div className="row" style={{ gap: "6px" }}>
              <input
                className="fld"
                style={{ margin: 0, flex: 1 }}
                placeholder="arxiv.org"
                aria-label="Rule domain"
                value={ruleDomain}
                onChange={(ev) => setRuleDomain(ev.target.value)}
              />
              <input
                className="fld"
                style={{ margin: 0, width: "120px" }}
                placeholder="#research"
                aria-label="Rule tag"
                value={ruleTag}
                onChange={(ev) => setRuleTag(ev.target.value)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") {
                    ev.preventDefault();
                    addDomainRule();
                  }
                }}
              />
              <button
                type="button"
                className="btn pri icon-btn"
                onClick={addDomainRule}
              >
                <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {settings.domainTagRules.length > 0 && (
              <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                {settings.domainTagRules.map((r) => (
                  <span
                    key={r.domain}
                    className="tag"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "var(--card)",
                    }}
                  >
                    <span>
                      {r.domain} → #{r.tag}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${r.domain} rule`}
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                        cursor: "pointer",
                        color: "inherit",
                        display: "inline-flex",
                      }}
                      onClick={() =>
                        onUpdate({
                          domainTagRules: settings.domainTagRules.filter(
                            (x) => x.domain !== r.domain,
                          ),
                        })
                      }
                    >
                      <X size={12} strokeWidth={2.8} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="row" style={{ gap: "6px", marginTop: "6px" }}>
              <input
                className="fld"
                style={{ margin: 0, flex: 1 }}
                placeholder="Keyword (e.g. tutorial, recipe)"
                aria-label="Rule keyword"
                value={kwText}
                onChange={(ev) => setKwText(ev.target.value)}
              />
              <input
                className="fld"
                style={{ margin: 0, width: "120px" }}
                placeholder="#guide"
                aria-label="Keyword rule tag"
                value={kwTag}
                onChange={(ev) => setKwTag(ev.target.value)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter") {
                    ev.preventDefault();
                    addKeywordRule();
                  }
                }}
              />
              <button
                type="button"
                className="btn pri icon-btn"
                onClick={addKeywordRule}
              >
                <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {settings.keywordTagRules.length > 0 && (
              <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                {settings.keywordTagRules.map((r) => (
                  <span
                    key={r.keyword}
                    className="tag"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      background: "var(--card)",
                    }}
                  >
                    <span>
                      “{r.keyword}” → #{r.tag}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${r.keyword} rule`}
                      style={{
                        background: "none",
                        border: 0,
                        padding: 0,
                        cursor: "pointer",
                        color: "inherit",
                        display: "inline-flex",
                      }}
                      onClick={() =>
                        onUpdate({
                          keywordTagRules: settings.keywordTagRules.filter(
                            (x) => x.keyword !== r.keyword,
                          ),
                        })
                      }
                    >
                      <X size={12} strokeWidth={2.8} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
        </div>
      </div>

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
