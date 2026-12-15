import { useState } from "react";

interface OnboardingProps {
  onComplete: (loadSamples: boolean) => void;
}

/** First-run welcome sheet introducing the four core Stash workflows with optional sample data opt-in. */
export function Onboarding({ onComplete }: OnboardingProps) {
  const [loadSamples, setLoadSamples] = useState(false);

  return (
    <>
      <h2>Welcome to Stash</h2>
      <div className="tog">📋 Paste anywhere to save instantly</div>
      <div className="tog">👉 Swipe a card: right pins, left archives</div>
      <div className="tog">🔎 Press / to search, Ctrl/⌘ K for commands</div>
      <div className="tog">⇪ Share links straight from other apps</div>
      <label
        className="row"
        style={{ marginTop: "12px", cursor: "pointer", userSelect: "none" }}
      >
        <input
          type="checkbox"
          checked={loadSamples}
          onChange={(ev) => setLoadSamples(ev.target.checked)}
        />
        <span>Load sample items to explore (you can delete them anytime)</span>
      </label>
      <p>
        <button
          type="button"
          className="btn pri"
          onClick={() => onComplete(loadSamples)}
        >
          Start stashing
        </button>
      </p>
    </>
  );
}
