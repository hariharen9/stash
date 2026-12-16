import { useState, type MouseEvent } from "react";
import { ChevronDown, ChevronRight, LayoutGrid, Table2 } from "lucide-react";
import { groupItems } from "../lib/group";
import type { FilterType, ItemStatus, SortType, StashItem } from "../lib/types";
import { ComparisonTable } from "./ComparisonTable";
import { ItemCard, type CardAction } from "./ItemCard";
import { ResurfaceCard } from "./ResurfaceCard";

const DAY_MS = 86_400_000;

interface TimelineProps {
  allItems: StashItem[];
  visibleItems: StashItem[];
  filter: FilterType;
  tag: string | null;
  site: string | null;
  query: string;
  sort: SortType;
  layoutMode: "cards" | "table";
  onChangeLayoutMode: (mode: "cards" | "table") => void;
  onClearSite: () => void;
  isSelecting: boolean;
  selectedIds: Set<string>;
  animatedIds: Set<string>;
  resurfaceEnabled: boolean;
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
  onSetStatus: (item: StashItem, status: ItemStatus | undefined) => void;
  onQuickNote: (item: StashItem, text: string) => void;
  onContextMenu: (ev: MouseEvent<HTMLElement>, item: StashItem) => void;
  onFocusCard: (id: string) => void;
}

/** Timeline with optional Trash banner, daily ResurfaceCard, Cards/Table toggle, and empty state. */
export function Timeline({
  allItems,
  visibleItems,
  filter,
  tag,
  site,
  query,
  sort,
  layoutMode,
  onChangeLayoutMode,
  onClearSite,
  isSelecting,
  selectedIds,
  animatedIds,
  resurfaceEnabled,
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
  onSetStatus,
  onQuickNote,
  onContextMenu,
  onFocusCard,
}: TimelineProps) {
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const groups = groupItems(visibleItems, sort);

  // Resurface candidate: non-trashed, non-archived item saved > 7 days ago
  let resurfaceItem: StashItem | null = null;
  if (
    resurfaceEnabled &&
    filter === "all" &&
    !query &&
    !tag &&
    !site &&
    !isSelecting &&
    !resurfaceDismissed
  ) {
    const now = Date.now();
    const candidates = allItems.filter(
      (i) => !i.trashedAt && !i.archived && now - i.createdAt > 7 * DAY_MS,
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
        {visibleItems.length > 0 && (
          <div className="row" style={{ margin: "6px 0 10px", gap: "8px", flexWrap: "wrap" }}>
            {site && (
              <button
                type="button"
                className="badge"
                style={{ background: "var(--ac)", cursor: "pointer", border: "2px solid var(--ink)" }}
                onClick={onClearSite}
              >
                🌐 {site} ×
              </button>
            )}
            <span className="mut">
              {visibleItems.length} item{visibleItems.length === 1 ? "" : "s"}
            </span>
            <span className="sp" />
            <div className="set-seg" style={{ flex: "0 0 auto" }}>
              <button
                type="button"
                className={`btn icon-btn set-seg-btn${layoutMode === "cards" ? " pri" : ""}`}
                style={{ padding: "4px 10px" }}
                onClick={() => onChangeLayoutMode("cards")}
              >
                <LayoutGrid size={13} strokeWidth={2.5} aria-hidden="true" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                className={`btn icon-btn set-seg-btn${layoutMode === "table" ? " pri" : ""}`}
                style={{ padding: "4px 10px" }}
                onClick={() => onChangeLayoutMode("table")}
              >
                <Table2 size={13} strokeWidth={2.5} aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          </div>
        )}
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
          layoutMode === "table" ? (
            <ComparisonTable
              items={visibleItems}
              onOpenDetail={onOpenDetail}
              onSelectTag={onSelectTag}
              onSetStatus={onSetStatus}
              onQuickNote={onQuickNote}
              onAction={onAction}
              onContextMenu={onContextMenu}
            />
          ) : (
            groups.map((group) => {
              const isPinnedGroup = group.label === "★ Pinned";
              const isCollapsed = isPinnedGroup && !pinnedOpen;

              return (
                <div key={group.label}>
                  {isPinnedGroup ? (
                    <button
                      type="button"
                      className="day"
                      aria-expanded={pinnedOpen}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        background: "none",
                        border: 0,
                        padding: 0,
                        cursor: "pointer",
                        color: "var(--mut)",
                      }}
                      onClick={() => setPinnedOpen((o) => !o)}
                    >
                      {pinnedOpen ? (
                        <ChevronDown size={14} strokeWidth={2.6} aria-hidden="true" />
                      ) : (
                        <ChevronRight size={14} strokeWidth={2.6} aria-hidden="true" />
                      )}
                      <span>
                        {group.label} ({group.items.length})
                      </span>
                    </button>
                  ) : (
                    <div className="day">{group.label}</div>
                  )}
                  {!isCollapsed && (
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
                            onSetStatus={onSetStatus}
                            onQuickNote={onQuickNote}
                            onContextMenu={onContextMenu}
                            onFocusCard={onFocusCard}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )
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
