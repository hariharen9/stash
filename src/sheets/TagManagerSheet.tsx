import { useMemo, useState } from "react";
import { Check, Copy, Globe, Pencil, Share2, Trash2, X } from "lucide-react";
import { colorForString } from "../lib/url";
import type { PublicCollection, StashItem } from "../lib/types";

interface TagManagerSheetProps {
  items: StashItem[];
  collections: PublicCollection[];
  onRenameTag: (fromTag: string, toTag: string) => Promise<void>;
  onDeleteTag: (tag: string) => Promise<void>;
  onPublishCollection: (tag: string) => Promise<string>;
  onUnpublishCollection: (id: string) => Promise<void>;
  onCopyShareUrl: (slug: string) => void;
  onClose: () => void;
}

/** Tag Manager modal for renaming/merging, deleting, and publishing tags as /s/<slug> collections. */
export function TagManagerSheet({
  items,
  collections,
  onRenameTag,
  onDeleteTag,
  onPublishCollection,
  onUnpublishCollection,
  onCopyShareUrl,
  onClose,
}: TagManagerSheetProps) {
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [targetName, setTargetName] = useState("");
  const [busyTag, setBusyTag] = useState<string | null>(null);

  const tagCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      if (item.trashedAt) continue;
      for (const t of item.tags) {
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const existingTagSet = useMemo(
    () => new Set(tagCounts.map(([t]) => t)),
    [tagCounts],
  );

  const collectionByTag = useMemo(() => {
    const map = new Map<string, PublicCollection>();
    for (const col of collections) map.set(col.tag, col);
    return map;
  }, [collections]);

  const cleanTarget = targetName.trim().toLowerCase().replace(/^#/, "");
  const isMerge =
    editingTag !== null &&
    cleanTarget.length > 0 &&
    cleanTarget !== editingTag &&
    existingTagSet.has(cleanTarget);

  const handleRenameSubmit = async (fromTag: string) => {
    if (!cleanTarget || cleanTarget === fromTag) {
      setEditingTag(null);
      return;
    }
    setBusyTag(fromTag);
    try {
      await onRenameTag(fromTag, cleanTarget);
      setEditingTag(null);
      setTargetName("");
    } finally {
      setBusyTag(null);
    }
  };

  return (
    <div className="set-wrap">
      <div className="set-head">
        <h2>Tag Manager</h2>
        <span className="mut">
          Rename, merge, delete, or share tags as public collections
        </span>
      </div>

      {tagCounts.length === 0 ? (
        <p className="mut">No tags yet. Add #tags to any saved item.</p>
      ) : (
        <div style={{ display: "grid", gap: "8px", maxHeight: "55vh", overflowY: "auto" }}>
          {tagCounts.map(([tag, count]) => {
            const col = collectionByTag.get(tag);
            const isEditing = editingTag === tag;
            const busy = busyTag === tag;

            return (
              <div
                key={tag}
                className="set-card"
                style={{ padding: "10px 12px", margin: 0 }}
              >
                <div className="row" style={{ gap: "8px", flexWrap: "wrap" }}>
                  <span
                    className="badge"
                    style={{
                      background: `color-mix(in srgb, ${colorForString(tag)} 55%, var(--card))`,
                    }}
                  >
                    #{tag}
                  </span>
                  <span className="mut">
                    {count} item{count === 1 ? "" : "s"}
                  </span>
                  {col && (
                    <span className="badge" style={{ background: "#8ce99a" }}>
                      <Globe size={11} strokeWidth={2.6} style={{ marginRight: "4px" }} />
                      Public /s/{col.slug}
                    </span>
                  )}
                  <span className="sp" />

                  {!isEditing && (
                    <>
                      <button
                        type="button"
                        className="btn icon-btn"
                        disabled={busy}
                        title="Rename or merge tag"
                        onClick={() => {
                          setEditingTag(tag);
                          setTargetName(tag);
                        }}
                      >
                        <Pencil size={13} strokeWidth={2.5} aria-hidden="true" />
                        <span>Rename / Merge</span>
                      </button>

                      {col ? (
                        <>
                          <button
                            type="button"
                            className="btn icon-btn"
                            title="Copy public link"
                            onClick={() => onCopyShareUrl(col.slug)}
                          >
                            <Copy size={13} strokeWidth={2.5} aria-hidden="true" />
                            <span>Copy link</span>
                          </button>
                          <button
                            type="button"
                            className="btn icon-btn"
                            disabled={busy}
                            title="Unpublish public collection"
                            onClick={async () => {
                              setBusyTag(tag);
                              try {
                                await onUnpublishCollection(col._id);
                              } finally {
                                setBusyTag(null);
                              }
                            }}
                          >
                            <X size={13} strokeWidth={2.5} aria-hidden="true" />
                            <span>Unpublish</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn icon-btn"
                          disabled={busy}
                          title="Publish as public read-only page"
                          onClick={async () => {
                            setBusyTag(tag);
                            try {
                              const slug = await onPublishCollection(tag);
                              onCopyShareUrl(slug);
                            } finally {
                              setBusyTag(null);
                            }
                          }}
                        >
                          <Share2 size={13} strokeWidth={2.5} aria-hidden="true" />
                          <span>Share</span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn icon-btn"
                        disabled={busy}
                        aria-label={`Delete #${tag}`}
                        title="Remove tag from all items"
                        onClick={async () => {
                          setBusyTag(tag);
                          try {
                            await onDeleteTag(tag);
                          } finally {
                            setBusyTag(null);
                          }
                        }}
                      >
                        <Trash2 size={13} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {isEditing && (
                  <form
                    className="row"
                    style={{ marginTop: "8px", gap: "6px" }}
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      void handleRenameSubmit(tag);
                    }}
                  >
                    <input
                      className="fld"
                      style={{ margin: 0, flex: 1 }}
                      autoFocus
                      placeholder="New tag name (existing name merges)"
                      value={targetName}
                      onChange={(ev) => setTargetName(ev.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn pri icon-btn"
                      disabled={busy || !cleanTarget || cleanTarget === tag}
                    >
                      <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                      <span>{isMerge ? `Merge into #${cleanTarget}` : "Rename"}</span>
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setEditingTag(null)}
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="set-foot">
        <span className="sp" />
        <button type="button" className="btn pri" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
