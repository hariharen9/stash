interface ConnectionDotProps {
  isOnline: boolean;
  queuedCount: number;
  onToggle: () => void;
}

/** Header connection indicator: pulsing green online, hollow orange offline. Click to toggle offline queue mode. */
export function ConnectionDot({
  isOnline,
  queuedCount,
  onToggle,
}: ConnectionDotProps) {
  const title = isOnline
    ? "Online — click to work offline"
    : queuedCount > 0
      ? `Offline (${queuedCount} queued) — click to go online`
      : "Offline — click to go online";

  return (
    <button
      type="button"
      className={`btn net ${isOnline ? "onl" : "offl"}`}
      aria-label={title}
      title={title}
      onClick={onToggle}
    >
      <span className="dot" />
    </button>
  );
}
