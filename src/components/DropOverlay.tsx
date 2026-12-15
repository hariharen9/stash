interface DropOverlayProps {
  active: boolean;
}

/** Full-screen drag-and-drop indicator. */
export function DropOverlay({ active }: DropOverlayProps) {
  return (
    <div className={`drop${active ? " on" : ""}`} aria-hidden={!active}>
      <div>Drop to stash</div>
    </div>
  );
}
