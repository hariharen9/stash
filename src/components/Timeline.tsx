import type { MouseEvent } from "react";
import { groupItems } from "../lib/group";
import type { FilterType, SortType, StashItem } from "../lib/types";
import { ItemCard, type CardAction } from "./ItemCard";
import { ResurfaceCard } from "./ResurfaceCard";

const DAY_MS = 86_400_000;

interface TimelineProps {
  allItems: StashItem[];
  visibleItems: StashItem[];
  filter: FilterType;
  tag: string | null;
  query: string;
  sort: SortType;
  isSelecting: boolean;
  selectedIds: Set<string>;
  animatedIds: Set<string>;
  resurfaceDismissed: boolean;
  onDismissResurface: () => void;
  onEmptyTrash: () => void;
  onToggleSelect: (id: string) => void;
  onStartSelect: (id: string) => void;
  onToggleCheckbox: (item: StashItem, lineIndex: number) => void;
  onOpenDetail: (item: StashItem) => void;
  onOpenLightbox: (item: StashItem) => void;
  onSelectTag: (tag: string) => void;
  onAction: (action: CardAction, item: StashItem) => void;
  onContextMenu: (ev: MouseEvent<HTMLElement>, item: StashItem) => void;
  onFocusCard: (id: string) => void;
}

/** Timeline with optional Trash banner, daily ResurfaceCard, grouped cards, and empty state. */
export function Timeline({
  allItems,
  visibleItems,
  filter,
  tag,
  query,
  sort,
  isSelecting,
  selectedIds,
  animatedIds,
  resurfaceDismissed,
  onDismissResurface,
  onEmptyTrash,
  onToggleSelect,
  onStartSelect,
  onToggleCheckbox,
  onOpenDetail,
  onOpenLightbox,
  onSelectTag,
  onAction,
  onContextMenu,
  onFocusCard,
}: TimelineProps) {
  const groups = groupItems(visibleItems, sort);

  // Resurface candidate: non-trashed, non-archived item saved > 24h ago
  let resurfaceItem: StashItem | null = null;
  if (
    filter === "all" &&
    !query &&
    !tag &&
    !isSelecting &&
    !resurfaceDismissed
  ) {
    const now = Date.now();
    const candidates = allItems.filter(
      (i) => !i.trashedAt && !i.archived && now - i.createdAt > DAY_MS,
    );
    if (candidates.length > 0) {
      resurfaceItem =
        candidates[Math.floor(now / DAY_MS) % candidates.length];
    }
  }

  let cardIndex = 0;

  return (
    <>
      <div id="hd">
        {filter === "trash" && visibleItems.length > 0 && (
          <div className="row" style={{ margin: "6px 0" }}>
            <span className="mut">Trash is emptied after 30 days.</span>
            <span className="sp" />
            <button type="button" className="btn" onClick={onEmptyTrash}>
              Empty trash
            </button>
          </div>
        )}
        {resurfaceItem && (
          <ResurfaceCard
            item={resurfaceItem}
            onOpen={onOpenDetail}
            onDismiss={onDismissResurface}
          />
        )}
      </div>

      <div id="out">
        {visibleItems.length > 0 ? (
          groups.map((group) => (
            <div key={group.label}>
              <div className="day">{group.label}</div>
              <div className="list">
                {group.items.map((item) => {
                  const idx = cardIndex++;
                  return (
                    <ItemCard
                      key={item.id}
                      item={item}
                      index={idx}
                      query={query}
                      isSelecting={isSelecting}
                      isSelected={selectedIds.has(item.id)}
                      animateIn={animatedIds.has(item.id)}
                      onToggleSelect={onToggleSelect}
                      onStartSelect={onStartSelect}
                      onToggleCheckbox={onToggleCheckbox}
                      onOpenDetail={onOpenDetail}
                      onOpenLightbox={onOpenLightbox}
                      onSelectTag={onSelectTag}
                      onAction={onAction}
                      onContextMenu={onContextMenu}
                      onFocusCard={onFocusCard}
                    />
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="empty">
            <div style={{ fontSize: "42px" }}>{query ? "🔍" : "📭"}</div>
            <b>{query ? `Nothing matches “${query}”` : "Nothing here yet"}</b>
            <p className="mut">
              {query
                ? "Try fewer words or clear the filters."
                : "Paste a link or type a note below to save your first item."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
