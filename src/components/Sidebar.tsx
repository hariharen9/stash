import { FilterChips } from "./FilterChips";
import { VaultMark } from "./VaultMark";
import type { FilterType, StashItem } from "../lib/types";

interface SidebarProps {
  items: StashItem[];
  activeFilter: FilterType;
  activeTag: string | null;
  activeSite: string | null;
  isSelecting: boolean;
  vaultActive: boolean;
  vaultCount: number;
  onOpenVault: () => void;
  onNewItem: () => void;
  onToggleSelect: () => void;
  onSelectFilter: (filter: FilterType) => void;
  onSelectTag: (tag: string) => void;
  onSelectSite: (site: string) => void;
  onOpenTagManager: () => void;
  onOpenMobileFilters: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
}

/** Responsive filter rail: horizontal chip bar on mobile, sticky sidebar on desktop. */
export function Sidebar({
  items,
  activeFilter,
  activeTag,
  activeSite,
  isSelecting,
  vaultActive,
  vaultCount,
  onOpenVault,
  onNewItem,
  onToggleSelect,
  onSelectFilter,
  onSelectTag,
  onSelectSite,
  onOpenTagManager,
  onOpenMobileFilters,
  onOpenHelp,
  onOpenSettings,
}: SidebarProps) {
  const live = items.filter((i) => !i.trashedAt && !i.archived);
  const unreadCount = live.filter((i) => !i.read).length;

  return (
    <aside className="side" aria-label="Filters and tags">
      <div className="side-head">
        <button
          type="button"
          className="btn pri side-new"
          onClick={onNewItem}
        >
          ＋ New item
        </button>
        <div className="side-stat">
          {live.length} saved · {unreadCount} unread
        </div>
      </div>

      <FilterChips
        items={items}
        activeFilter={activeFilter}
        activeTag={activeTag}
        activeSite={activeSite}
        isSelecting={isSelecting}
        onToggleSelect={onToggleSelect}
        onSelectFilter={onSelectFilter}
        onSelectTag={onSelectTag}
        onSelectSite={onSelectSite}
        onOpenTagManager={onOpenTagManager}
        onOpenMobileFilters={onOpenMobileFilters}
        vaultActive={vaultActive}
        vaultCount={vaultCount}
        onOpenVault={onOpenVault}
      />

      <div className="side-vault grp">Private</div>
      <button
        type="button"
        className={`chip side-vault-chip${vaultActive ? " on" : ""}`}
        onClick={onOpenVault}
      >
        <VaultMark className="vault-inline-mark" width={20} height={19} />
        <span>Vault</span>
        <span className="n">{vaultCount}</span>
      </button>

      <div className="side-foot">
        <button type="button" className="btn" onClick={onOpenHelp}>
          ? Shortcuts
        </button>
        <button type="button" className="btn" onClick={onOpenSettings}>
          ⚙ Settings
        </button>
      </div>
    </aside>
  );
}
