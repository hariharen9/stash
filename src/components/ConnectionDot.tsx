interface ConnectionDotProps {
  isOnline: boolean;
  queuedCount: number;
}

/** Header connection indicator: pulsing green online, hollow orange offline. */
export function ConnectionDot({ isOnline, queuedCount }: ConnectionDotProps) {
  const title = isOnline
    ? "Online — synced with Convex"
    : queuedCount > 0
      ? `Offline — ${queuedCount} queued`
      : "Offline — saves queue locally";

  return (
    <button
      type="button"
      className={`btn net ${isOnline ? "onl" : "offl"}`}
      aria-label={title}
      title={title}
    >
      <span className="dot" />
    </button>
  );
}
