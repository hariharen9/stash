interface OnboardingProps {
  onComplete: () => void;
}

/** First-run welcome sheet introducing the four core Stash workflows. */
export function Onboarding({ onComplete }: OnboardingProps) {
  return (
    <>
      <h2>Welcome to Stash</h2>
      <div className="tog">📋 Paste anywhere to save instantly</div>
      <div className="tog">👉 Swipe a card: right pins, left archives</div>
      <div className="tog">🔎 Press / to search, Ctrl/⌘ K for commands</div>
      <div className="tog">⇪ Share links straight from other apps</div>
      <p>
        <button type="button" className="btn pri" onClick={onComplete}>
          Start stashing
        </button>
      </p>
    </>
  );
}
