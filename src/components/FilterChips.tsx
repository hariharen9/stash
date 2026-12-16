import { collectSites, collectTags, countForFilter } from "../lib/group";
import { VaultMark } from "./VaultMark";
import { colorForString } from "../lib/url";
import {
  FILTER_LIST,
  SMART_FILTER_LIST,
  type FilterType,
  type StashItem,
} from "../lib/types";

interface FilterChipsProps {
  items: StashItem[];
  activeFilter: FilterType;
  activeTag: string | null;
  activeSite: string | null;
  isSelecting: boolean;
  onToggleSelect: () => void;
  onSelectFilter: (filter: FilterType) => void;
  onSelectTag: (tag: string) => void;
  onSelectSite: (site: string) => void;
  onOpenTagManager: () => void;
  onOpenMobileFilters?: () => void;
  vaultActive?: boolean;
  vaultCount?: number;
  onOpenVault?: () => void;
}

const MOBILE_PRIMARY_FILTERS: ReadonlyArray<FilterType> = [
  "all",
  "unread",
  "link",
  "text",
  "pinned",
];

/** Library filter chips with counts, sites, and tag filter chips (compact on mobile, full sidebar on desktop). */
export function FilterChips({
  items,
  activeFilter,
  activeTag,
  activeSite,
  isSelecting,
  onToggleSelect,
  onSelectFilter,
  onSelectTag,
  onSelectSite,
  onOpenTagManager,
  onOpenMobileFilters,
  vaultActive,
  vaultCount,
  onOpenVault,
}: FilterChipsProps) {
  const tags = collectTags(items);
  const sites = collectSites(items).slice(0, 10);

  return (
    <div className="chips">
      {onOpenMobileFilters && (
        <button
          type="button"
          className={`chip mob-only${activeTag || activeSite || !MOBILE_PRIMARY_FILTERS.includes(activeFilter) ? " on" : ""}`}
          onClick={onOpenMobileFilters}
        >
          ☰ Filters
        </button>
      )}
      <button
        type="button"
        className={`chip selchip${isSelecting ? " on" : ""}`}
        onClick={onToggleSelect}
      >
        ☑ Select
      </button>
      {onOpenVault && (
        <button
          type="button"
          className={`chip mob-only vault-mob-chip${vaultActive ? " on" : ""}`}
          onClick={onOpenVault}
        >
          <VaultMark className="vault-inline-mark" width={16} height={15} />
          <span>Vault</span>
          {vaultCount !== undefined && <span className="n">{vaultCount}</span>}
        </button>
      )}
      <div className="grp">Library</div>
      {FILTER_LIST.map(([filter, label]) => {
        const isMobilePrimary = MOBILE_PRIMARY_FILTERS.includes(filter);
        const isActive = activeFilter === filter && !activeTag && !activeSite;
        return (
          <button
            key={filter}
            type="button"
            className={`chip${isActive ? " on" : ""}${!isMobilePrimary && !isActive ? " mob-hide" : ""}`}
            onClick={() => onSelectFilter(filter)}
          >
            <span>{label}</span>
            <span className="n">{countForFilter(items, filter)}</span>
          </button>
        );
      })}
      <div className="grp">Smart Views</div>
      {SMART_FILTER_LIST.map(([filter, label]) => {
        const isActive = activeFilter === filter && !activeTag && !activeSite;
        return (
          <button
            key={filter}
            type="button"
            className={`chip${isActive ? " on" : " mob-hide"}`}
            onClick={() => onSelectFilter(filter)}
          >
            <span>{label}</span>
            <span className="n">{countForFilter(items, filter)}</span>
          </button>
        );
      })}
      {sites.length > 0 && (
        <>
          <div className="grp">Sites</div>
          {sites.map(({ site, count }) => (
            <button
              key={site}
              type="button"
              className={`chip${activeSite === site ? " on" : " mob-hide"}`}
              onClick={() => onSelectSite(site)}
            >
              <span>{site}</span>
              <span className="n">{count}</span>
            </button>
          ))}
        </>
      )}
      {tags.length > 0 && (
        <>
          <div className="grp tag-grp">
            <span>Tags</span>
            <button
              type="button"
              className="tag tag-manage"
              onClick={onOpenTagManager}
            >
              Manage
            </button>
          </div>
          <div className="taglist">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`chip${activeTag === tag ? " on" : " mob-hide"}`}
                style={
                  activeTag === tag
                    ? undefined
                    : {
                        background: `color-mix(in srgb, ${colorForString(tag)} 42%, var(--card))`,
                      }
                }
                onClick={() => onSelectTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
