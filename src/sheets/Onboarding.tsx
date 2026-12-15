import { useState } from "react";

interface OnboardingProps {
  onComplete: (loadSamples: boolean) => void;
}

const FEATURES = [
  {
    color: "#ffd93d",
    icon: "⚡",
    title: "Capture in 1 second",
    desc: "Paste links, notes, or images anywhere with Ctrl/⌘ V, or drag & drop.",
  },
  {
    color: "#74c0fc",
    icon: "🔎",
    title: "Find anything fast",
    desc: "Press / for instant search, or Ctrl/⌘ K for the command palette.",
  },
  {
    color: "#8ce99a",
    icon: "📡",
    title: "Offline-first sync",
    desc: "Saves made offline queue locally and sync the moment you reconnect.",
  },
  {
    color: "#ff7eb6",
    icon: "👉",
    title: "Touch & share ready",
    desc: "Swipe right to pin, left to archive, or share straight from Android.",
  },
] as const;

/** First-run welcome sheet introducing Stash's core workflows with optional sample data opt-in. */
export function Onboarding({ onComplete }: OnboardingProps) {
  const [loadSamples, setLoadSamples] = useState(false);

  return (
    <div className="onb">
      <div className="row" style={{ gap: "10px", marginBottom: "8px" }}>
        <span className="logo">Stash</span>
        <span className="mut">save it, find it</span>
      </div>

      <h2 style={{ marginBottom: "4px" }}>Welcome to your personal stash</h2>
      <p className="mut" style={{ margin: "0 0 14px" }}>
        A fast, self-hosted home for links, quick notes, checklists, and images.
      </p>

      <div className="onb-grid">
        {FEATURES.map((f) => (
          <div key={f.title} className="onb-card">
            <span className="onb-ico" style={{ background: f.color }}>
              {f.icon}
            </span>
            <div>
              <div className="onb-ttl">{f.title}</div>
              <div className="onb-desc">{f.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <label className="onb-sample">
        <input
          type="checkbox"
          checked={loadSamples}
          onChange={(ev) => setLoadSamples(ev.target.checked)}
        />
        <div>
          <div className="onb-ttl">Explore with sample items</div>
          <div className="onb-desc">
            Adds 11 real links, notes, a checklist, and an image. Unload anytime
            in Settings.
          </div>
        </div>
      </label>

      <button
        type="button"
        className="btn pri"
        style={{ width: "100%", padding: "12px", fontSize: "16px" }}
        onClick={() => onComplete(loadSamples)}
      >
        Start stashing →
      </button>
    </div>
  );
}
