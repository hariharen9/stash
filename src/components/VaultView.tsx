import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeft,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { VaultMark } from "./VaultMark";
import { ItemCard, type CardAction } from "./ItemCard";
import { Sheet } from "./Sheet";
import type { VaultItem } from "../hooks/useVault";
import { dayLabel } from "../lib/group";
import { extractMultipleUrls } from "../lib/url";
import type { SortType, StashItem } from "../lib/types";

interface VaultViewProps {
  isConfigured: boolean;
  isUnlocked: boolean;
  items: VaultItem[];
  tags: string[];
  searchQuery: string;
  isBusy: boolean;
  error: string | null;
  sort: SortType;
  onCreate: (input: {
    text: string;
    type?: "link" | "text";
    tags?: string[];
  }) => Promise<void>;
  onUnlock: (passphrase: string) => Promise<boolean>;
  onSetup: (passphrase: string) => Promise<boolean>;
  onLock: () => void;
  onUpdate: (
    id: string,
    patch: { title?: string; text?: string; tags?: string[] },
  ) => Promise<void>;
  onPin: (id: string, pinned: boolean) => Promise<void>;
  onTrash: (id: string) => Promise<void>;
  onRestore: (id: string) => Promise<void>;
  onPurge: (id: string) => Promise<void>;
  onClearError: () => void;
  onToast: (msg: string, actionLabel?: string, onAction?: () => void) => void;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onClose: () => void;
}

/** Encrypted vault view: rich cards & capture bar with encrypted storage. */
export function VaultView({
  isConfigured,
  isUnlocked,
  items,
  tags,
  searchQuery,
  isBusy,
  error,
  sort,
  onCreate,
  onUnlock,
  onSetup,
  onLock,
  onUpdate,
  onPin,
  onTrash,
  onRestore,
  onPurge,
  onClearError,
  onToast,
  onSearchChange,
  onClearSearch,
  onClose,
}: VaultViewProps) {
  const [passphrase, setPassphrase] = useState("");
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editText, setEditText] = useState("");
  const [editTags, setEditTags] = useState("");
  const [showTrash, setShowTrash] = useState(false);
  const [multiLinks, setMultiLinks] = useState<{
    urls: string[];
    inlineTags: string[];
    raw: string;
  } | null>(null);
  const draftInputRef = useRef<HTMLInputElement>(null);
  const draftAreaRef = useRef<HTMLTextAreaElement>(null);

  // Paste anywhere in the unlocked vault view saves into the vault (never the main library).
  useEffect(() => {
    if (!isUnlocked) return;
    const handlePaste = (ev: ClipboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, [contenteditable='true'], [contenteditable='']",
        )
      ) {
        return;
      }
      const text = ev.clipboardData?.getData("text") ?? "";
      if (!text.trim()) return;
      ev.preventDefault();
      void submitRaw(text);
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isUnlocked, onCreate]);

  const submitRaw = async (
    raw: string,
    opts?: { forceNote?: boolean },
  ) => {
    if (!raw.trim() || isBusy) return;
    if (!opts?.forceNote) {
      const multi = extractMultipleUrls(raw);
      if (multi) {
        setMultiLinks({ urls: multi.urls, inlineTags: multi.inlineTags, raw });
        return;
      }
    }
    const inlineTags = [
      ...new Set(
        [...raw.matchAll(/(^|\s)#([a-z0-9_-]{1,32})(?=\s|$)/gi)].map((m) =>
          m[2].toLowerCase(),
        ),
      ),
    ];
    await onCreate({ text: raw, tags: inlineTags });
  };

  const submitDraft = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const raw = draft;
    if (!raw.trim() || isBusy) return;
    setDraft("");
    setExpanded(false);
    await submitRaw(raw);
  };

  const handleInputKeyDown = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === "Enter" && ev.shiftKey) {
      ev.preventDefault();
      setDraft((v) => (v ? `${v}\n` : ""));
      setExpanded(true);
    }
  };

  const handleAreaKeyDown = (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
      ev.preventDefault();
      const raw = draft;
      if (!raw.trim() || isBusy) return;
      setDraft("");
      setExpanded(false);
      void submitRaw(raw);
    }
  };

  useEffect(() => {
    if (expanded) draftAreaRef.current?.focus();
  }, [expanded]);

  const insertTodo = () => {
    if (!expanded) setExpanded(true);
    setDraft((prev) => {
      const needsNewline = prev.length > 0 && !prev.endsWith("\n");
      return `${prev}${needsNewline ? "\n" : ""}- [ ] `;
    });
    window.setTimeout(() => draftAreaRef.current?.focus(), 0);
  };

  const appendTag = (tag: string) => {
    setDraft((prev) => {
      const token = `#${tag}`;
      if (new RegExp(`(^|\\s)${token}(\\s|$)`, "i").test(prev)) return prev;
      const needsSpace = prev.length > 0 && !/\s$/.test(prev);
      return `${prev}${needsSpace ? " " : ""}${token} `;
    });
    window.setTimeout(() => {
      if (expanded) draftAreaRef.current?.focus();
      else draftInputRef.current?.focus();
    }, 0);
  };

  const startEdit = (item: VaultItem) => {
    setEditingId(item.id);
    setEditTitle(item.title ?? "");
    setEditText(item.text ?? "");
    setEditTags(item.tags.join(", "));
  };

  const saveEdit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!editingId) return;
    const parsedTags = [
      ...new Set(
        editTags
          .split(",")
          .map((s) => s.trim().toLowerCase().replace(/^#/, ""))
          .filter(Boolean),
      ),
    ];
    await onUpdate(editingId, {
      title: editTitle.trim() || undefined,
      text: editText,
      tags: parsedTags,
    });
    setEditingId(null);
    onToast("Vault item saved ✓");
  };

  const copyItem = async (item: StashItem) => {
    try {
      await navigator.clipboard.writeText(
        item.type === "link" ? (item.url ?? item.text) : item.text,
      );
      onToast("Copied ⧉");
    } catch {
      onToast("Copy blocked in this browser");
    }
  };

  const toggleCheckbox = (item: StashItem, lineIndex: number) => {
    const lines = item.text.split("\n");
    const line = lines[lineIndex];
    if (!line) return;
    if (/^- \[ \] /.test(line)) {
      lines[lineIndex] = line.replace(/^- \[ \] /, "- [x] ");
    } else if (/^- \[x\] /i.test(line)) {
      lines[lineIndex] = line.replace(/^- \[x\] /i, "- [ ] ");
    } else {
      return;
    }
    void onUpdate(item.id, { text: lines.join("\n") });
  };

  const handleCardAction = (action: CardAction, item: StashItem) => {
    switch (action) {
      case "copy":
        void copyItem(item);
        break;
      case "open":
        if (item.url) window.open(item.url, "_blank", "noopener");
        break;
      case "pin":
        void onPin(item.id, !item.pinned);
        break;
      case "edit":
        startEdit(item as VaultItem);
        break;
      case "del":
        void onTrash(item.id);
        onToast("Moved to vault trash", "Restore", () => {
          void onRestore(item.id);
        });
        break;
      case "restore":
        void onRestore(item.id);
        break;
      case "purge":
        void onPurge(item.id);
        break;
      default:
        break;
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = items.filter((item) => {
      if (item.trashedAt && !showTrash) return false;
      if (!item.trashedAt && showTrash) return false;
      if (selectedTag && !item.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = [
          item.title ?? "",
          item.text,
          item.url ?? "",
          item.siteName ?? "",
          item.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        return q.split(/\s+/).every((w) => hay.includes(w));
      }
      return true;
    });
    return [...matched].sort((a, b) => {
      if (Number(b.pinned) !== Number(a.pinned)) {
        return Number(b.pinned) - Number(a.pinned);
      }
      if (sort === "old") return a.createdAt - b.createdAt;
      if (sort === "az") {
        return (a.title || a.text).localeCompare(b.title || b.text);
      }
      return b.createdAt - a.createdAt;
    });
  }, [items, searchQuery, selectedTag, showTrash, sort]);

  const groups = useMemo(() => {
    const map = new Map<string, VaultItem[]>();
    for (const item of filteredItems) {
      const key = item.pinned ? "★ Pinned" : dayLabel(item.createdAt);
      const list = map.get(key);
      if (list) list.push(item);
      else map.set(key, [item]);
    }
    return [...map.entries()];
  }, [filteredItems]);

  const submitPassphrase = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (isBusy || passphrase.length < 6) return;
    const ok = isConfigured
      ? await onUnlock(passphrase)
      : await onSetup(passphrase);
    if (ok) {
      setPassphrase("");
      onToast(isConfigured ? "Vault unlocked" : "Vault created ✓");
    }
  };

  if (!isUnlocked) {
    return (
      <div className="vault-gate">
        <button
          type="button"
          className="btn icon-btn vault-gate-back"
          onClick={onClose}
          title="Back to library"
        >
          <ArrowLeft size={15} strokeWidth={2.6} aria-hidden="true" />
          <span>Library</span>
        </button>
        <div className="vault-gate-card">
          <div className="vault-emblem">
            <VaultMark />
          </div>
          <h2>{isConfigured ? "Your private space" : "Create your vault"}</h2>
          <p className="mut" style={{ margin: "0 0 18px", textAlign: "center" }}>
            {isConfigured
              ? "Encrypted. Only you hold the key."
              : "One passphrase encrypts everything inside. It can’t be recovered if lost."}
          </p>
          <form onSubmit={submitPassphrase} className="vault-form">
            <label htmlFor="vault-passphrase" className="set-lbl">
              {isConfigured ? "Passphrase" : "Choose a passphrase (min 6 chars)"}
            </label>
            <input
              id="vault-passphrase"
              className="fld"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={passphrase}
              onChange={(ev) => {
                setPassphrase(ev.target.value);
                if (error) onClearError();
              }}
              disabled={isBusy}
            />
            {error && (
              <div className="vault-err" role="alert">
                {error}
              </div>
            )}
            <button
              type="submit"
              className="btn pri vault-submit"
              disabled={isBusy || passphrase.length < 6}
            >
              <KeyRound size={16} strokeWidth={2.6} aria-hidden="true" />
              <span>
                {isBusy
                  ? isConfigured
                    ? "Unlocking…"
                    : "Creating…"
                  : isConfigured
                    ? "Unlock Vault"
                    : "Create Vault"}
              </span>
            </button>
          </form>
          <div className="vault-note">
            <ShieldCheck size={14} strokeWidth={2.4} aria-hidden="true" />
            <span>Encrypted in your browser. Your data stays private in Stash.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vault-wrap">
      <div className="vault-bar">
        <button
          type="button"
          className="btn icon-btn"
          onClick={onClose}
          title="Back to library"
        >
          <ArrowLeft size={15} strokeWidth={2.6} aria-hidden="true" />
          <span>Library</span>
        </button>
        <div className="row" style={{ gap: "8px", flexWrap: "wrap", flex: 1 }}>
          <span className="badge vault-badge" style={{ background: "var(--ac)" }}>
            <VaultMark className="vault-inline-mark" width={14} height={13} />
            <span>Vault unlocked</span>
          </span>
          <input
            className="search"
            type="search"
            style={{
              margin: 0,
              flex: 1,
              minWidth: "160px",
              boxShadow: "none",
              padding: "6px 10px",
            }}
            placeholder="Search vault…"
            value={searchQuery}
            onChange={(ev) => onSearchChange(ev.target.value)}
          />
        </div>
        <button
          type="button"
          className={`btn icon-btn${showTrash ? " pri" : ""}`}
          onClick={() => setShowTrash((v) => !v)}
          title="Toggle vault trash"
        >
          <Trash2 size={15} strokeWidth={2.6} aria-hidden="true" />
          <span>{showTrash ? "Exit trash" : "Trash"}</span>
        </button>
        <button
          type="button"
          className="btn icon-btn"
          onClick={() => {
            setPassphrase("");
            onLock();
            onToast("Vault locked");
          }}
        >
          <Lock size={15} strokeWidth={2.6} aria-hidden="true" />
          <span>Lock</span>
        </button>
      </div>

      <div className="cap vault-cap">
        <div className="cap-hint" style={{ flexWrap: "wrap", gap: "6px" }}>
          <b>Vault capture</b>
          <span className="sp" />
          <span className="mut">
            <kbd>Shift+↵</kbd> multi-line · <kbd>Ctrl/⌘+↵</kbd> save
          </span>
        </div>
        <form onSubmit={submitDraft}>
          {expanded ? (
            <textarea
              ref={draftAreaRef}
              className="cap-area"
              rows={4}
              placeholder={
                "Write a secret note, - [ ] todo list, or paste a link…\nAdd #tags anywhere (Ctrl/⌘ + ↵ to save)"
              }
              value={draft}
              onChange={(ev) => setDraft(ev.target.value)}
              onKeyDown={handleAreaKeyDown}
            />
          ) : (
            <input
              ref={draftInputRef}
              placeholder="Paste a private link or type a secret note… #tags"
              autoComplete="off"
              value={draft}
              onChange={(ev) => setDraft(ev.target.value)}
              onKeyDown={handleInputKeyDown}
            />
          )}
          <button
            type="submit"
            className="btn pri"
            disabled={isBusy || !draft.trim()}
            aria-label="Save to vault"
          >
            <Plus size={16} strokeWidth={2.8} aria-hidden="true" />
            <span>Save</span>
          </button>
        </form>
        {expanded && (
          <div className="cap-tools">
            <button
              type="button"
              className="tag cap-tool-btn"
              onClick={insertTodo}
            >
              + ☐ Todo
            </button>
            {tags.slice(0, 8).map((t) => (
              <button
                key={t}
                type="button"
                className="tag cap-tool-btn"
                onClick={() => appendTag(t)}
              >
                +#{t}
              </button>
            ))}
            <span className="sp" />
            <button
              type="button"
              className="tag cap-tool-btn"
              onClick={() => setExpanded(false)}
            >
              Collapse
            </button>
          </div>
        )}
      </div>

      {tags.length > 0 && (
        <div
          className="row"
          style={{ gap: "6px", flexWrap: "wrap", margin: "10px 0 0" }}
        >
          {selectedTag && (
            <button
              type="button"
              className="chip on"
              onClick={() => setSelectedTag(null)}
            >
              #{selectedTag} ×
            </button>
          )}
          {tags
            .filter((t) => t !== selectedTag)
            .map((t) => (
              <button
                key={t}
                type="button"
                className="chip"
                onClick={() => setSelectedTag(t)}
              >
                #{t}
              </button>
            ))}
        </div>
      )}

      <div id="out" style={{ marginTop: "14px" }}>
        {filteredItems.length === 0 ? (
          <div className="empty">
            <div style={{ fontSize: "38px" }}>
              {searchQuery || selectedTag ? "🔍" : "🔐"}
            </div>
            <b>
              {searchQuery
                ? `Nothing matches “${searchQuery}”`
                : selectedTag
                  ? `No vault items tagged #${selectedTag}`
                  : showTrash
                    ? "Vault trash is empty"
                    : "The vault is empty"}
            </b>
            <p className="mut">
              {searchQuery || selectedTag
                ? "Try a different search or clear the filters."
                : showTrash
                  ? "Deleted vault items show up here for 30 days."
                  : "Paste a link or note above — it will be encrypted before leaving this device."}
            </p>
          </div>
        ) : (
          groups.map(([label, groupItems]) => (
            <div key={label}>
              <div className="day">{label}</div>
              <div className="list">
                {groupItems.map((item, idx) => (
                  <div key={item.id} className="vault-card-wrap">
                    <ItemCard
                      item={item as StashItem}
                      index={idx}
                      query={searchQuery}
                      isSelecting={false}
                      isSelected={false}
                      animateIn={false}
                      hideRemoteMedia
                      onToggleSelect={() => {}}
                      onStartSelect={() => {}}
                      onToggleCheckbox={toggleCheckbox}
                      onOpenDetail={(it) => startEdit(it as VaultItem)}
                      onOpenLightbox={() => {}}
                      onSelectTag={(tag) =>
                        setSelectedTag(selectedTag === tag ? null : tag)
                      }
                      onAction={handleCardAction}
                      onQuickNote={(it, nextText) => {
                        void onUpdate(it.id, { text: nextText });
                        onToast("Note saved ✓");
                      }}
                      onContextMenu={() => {}}
                      onFocusCard={() => {}}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {searchQuery && (
        <div className="row" style={{ marginTop: "12px" }}>
          <button type="button" className="btn" onClick={onClearSearch}>
            Clear search
          </button>
        </div>
      )}

      {editingId && (
        <Sheet open onClose={() => setEditingId(null)}>
          <form onSubmit={saveEdit}>
            <h2>Edit vault item</h2>
            <label htmlFor="vault-edit-title">Title</label>
            <input
              id="vault-edit-title"
              className="fld"
              value={editTitle}
              onChange={(ev) => setEditTitle(ev.target.value)}
            />
            <div className="row" style={{ marginBottom: "4px" }}>
              <label htmlFor="vault-edit-text">Note</label>
              <span className="sp" />
              <button
                type="button"
                className="tag"
                style={{ background: "none" }}
                onClick={() =>
                  setEditText((prev) => {
                    const nl =
                      prev.length > 0 && !prev.endsWith("\n") ? "\n" : "";
                    return `${prev}${nl}- [ ] `;
                  })
                }
              >
                + ☐ Add todo
              </button>
            </div>
            <textarea
              id="vault-edit-text"
              className="fld"
              rows={4}
              value={editText}
              onChange={(ev) => setEditText(ev.target.value)}
            />
            <label htmlFor="vault-edit-tags">Tags (comma separated)</label>
            <input
              id="vault-edit-tags"
              className="fld"
              value={editTags}
              onChange={(ev) => setEditTags(ev.target.value)}
            />
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => setEditingId(null)}
              >
                Cancel
              </button>
              <span className="sp" />
              <button type="submit" className="btn pri">
                Save changes
              </button>
            </div>
          </form>
        </Sheet>
      )}

      {multiLinks && (
        <Sheet open onClose={() => setMultiLinks(null)}>
          <div>
            <h2>Split {multiLinks.urls.length} pasted links?</h2>
            <p className="mut" style={{ margin: "0 0 12px" }}>
              We detected {multiLinks.urls.length} URLs. Save each as its own
              encrypted link card, or keep them together as one note.
            </p>
            <div className="row" style={{ gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const raw = multiLinks.raw;
                  setMultiLinks(null);
                  void submitRaw(raw, { forceNote: true });
                }}
              >
                Save as 1 note
              </button>
              <span className="sp" />
              <button
                type="button"
                className="btn pri"
                onClick={() => {
                  const { urls, inlineTags } = multiLinks;
                  setMultiLinks(null);
                  void (async () => {
                    for (const url of urls) {
                      await onCreate({ text: url, type: "link", tags: inlineTags });
                    }
                    onToast(`Saved ${urls.length} vault links ✓`);
                  })();
                }}
              >
                Split into {multiLinks.urls.length} cards
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
