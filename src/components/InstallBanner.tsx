interface InstallBannerProps {
  visible: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

/** Dismissible PWA install banner shown after onboarding. */
export function InstallBanner({
  visible,
  onInstall,
  onDismiss,
}: InstallBannerProps) {
  if (!visible) return null;

  return (
    <div className="ib" role="region" aria-label="Install app">
      <span>📲 Install Stash for faster saving and the share sheet.</span>
      <button type="button" className="btn" onClick={onInstall}>
        Install
      </button>
      <button
        type="button"
        className="btn"
        aria-label="Dismiss"
        onClick={onDismiss}
      >
        ✕
      </button>
    </div>
  );
}
