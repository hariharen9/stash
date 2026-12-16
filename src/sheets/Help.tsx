interface HelpProps {
  onClose: () => void;
}

/** Keyboard and touch gesture shortcuts reference sheet. */
export function Help({ onClose }: HelpProps) {
  return (
    <>
      <h2>Shortcuts</h2>
      <div className="tog">
        <span>Search</span>
        <b>/</b>
      </div>
      <div className="tog">
        <span>New item</span>
        <b>N</b>
      </div>
      <div className="tog">
        <span>Save pasted text, links or images</span>
        <b>Ctrl/⌘ V anywhere</b>
      </div>
      <div className="tog">
        <span>Move between items</span>
        <b>J / K</b>
      </div>
      <div className="tog">
        <span>Open focused item</span>
        <b>Enter</b>
      </div>
      <div className="tog">
        <span>Pin, archive, edit focused</span>
        <b>P / A / E</b>
      </div>
      <div className="tog">
        <span>Card actions</span>
        <b>Right-click</b>
      </div>
      <div className="tog">
        <span>Close or clear</span>
        <b>Esc</b>
      </div>
      <div className="tog">
        <span>Command palette</span>
        <b>Ctrl/⌘ K</b>
      </div>
      <div className="tog">
        <span>Swipe a card (touch)</span>
        <b>→ pin, ← archive</b>
      </div>
      <div className="tog">
        <span>Open encrypted Vault</span>
        <b>Sidebar / Vault button</b>
      </div>
      <div className="tog">
        <span>This help</span>
        <b>?</b>
      </div>
      <p>
        <button type="button" className="btn pri" onClick={onClose}>
          Got it
        </button>
      </p>
    </>
  );
}
