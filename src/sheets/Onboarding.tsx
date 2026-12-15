import { useState } from "react";
import { Search, Sparkles, WifiOff, Zap } from "lucide-react";

interface OnboardingProps {
  onComplete: (loadSamples: boolean) => void;
}

const FEATURES = [
  {
    color: "#ffd93d",
    Icon: Zap,
    title: "1-second capture",
    desc: "Paste links, notes, or images anywhere with Ctrl/⌘ V, or press Shift+↵ for todos.",
  },
  {
    color: "#74c0fc",
    Icon: Sparkles,
    title: "Smart link cards",
    desc: "Rich previews & inline players for YouTube, Spotify, GitHub, 𝕏, PDFs, and more.",
  },
  {
    color: "#8ce99a",
    Icon: Search,
    title: "Find anything fast",
    desc: "Press / to search everything, Ctrl/⌘ K for commands, or filter by colored #tags.",
  },
  {
    color: "#ff7eb6",
    Icon: WifiOff,
    title: "Offline & touch ready",
    desc: "Queues saves offline automatically. Swipe right to pin, left to archive on mobile.",
  },
] as const;

/** First-run welcome modal introducing Stash's core workflows with optional sample data opt-in. */
export function Onboarding({ onComplete }: OnboardingProps) {
  const [loadSamples, setLoadSamples] = useState(false);

  return (
    <div className="onb">
      <div className="onb-head">
        <div className="row" style={{ gap: "10px" }}>
          <span className="logo">Stash</span>
          <span className="badge" style={{ background: "var(--card)" }}>
            self-hosted
          </span>
        </div>
        <span className="mut">save it, find it</span>
      </div>

      <h2 className="onb-hero-ttl">Your fast, tactile save-for-later inbox.</h2>
      <p className="mut" style={{ margin: "0 0 14px" }}>
        Built to replace the self-DM clipboard habit—links, interactive todos,
        notes, and images synced to your own Convex backend.
      </p>

      <div className="onb-grid">
        {FEATURES.map(({ color, Icon, title, desc }) => (
          <div key={title} className="onb-card">
            <span className="onb-ico" style={{ background: color, color: "#161616" }}>
              <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
            </span>
            <div>
              <div className="onb-ttl">{title}</div>
              <div className="onb-desc">{desc}</div>
            </div>
          </div>
        ))}
      </div>

      <label className={`onb-sample${loadSamples ? " is-on" : ""}`}>
        <input
          type="checkbox"
          checked={loadSamples}
          onChange={(ev) => setLoadSamples(ev.target.checked)}
        />
        <div style={{ flex: 1 }}>
          <div className="row" style={{ gap: "6px" }}>
            <span className="onb-ttl">Explore with 20 sample items</span>
            <span className="badge" style={{ background: "var(--ac)" }}>
              optional
            </span>
          </div>
          <div className="onb-desc">
            Loads YouTube, Spotify, GitHub, PDF, checklists &amp; tags so you
            can test everything right away. Unload anytime in Settings.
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
