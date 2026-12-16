import { collectSites, collectTags, countForFilter } from "../lib/group";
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
}

/** Library filter chips with counts, sites, and tag filter chips (horizontal on mobile, sidebar on desktop). */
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
}: FilterChipsProps) {
  const tags = collectTags(items);
  const sites = collectSites(items).slice(0, 10);

  return (
    <div className="chips">
      <button
        type="button"
        className={`chip selchip${isSelecting ? " on" : ""}`}
        onClick={onToggleSelect}
      >
        ☑ Select
      </button>
      <div className="grp">Library</div>
      {FILTER_LIST.map(([filter, label]) => (
        <button
          key={filter}
          type="button"
          className={`chip${activeFilter === filter && !activeTag && !activeSite ? " on" : ""}`}
          onClick={() => onSelectFilter(filter)}
        >
          <span>{label}</span>
          <span className="n">{countForFilter(items, filter)}</span>
        </button>
      ))}
      <div className="grp">Smart Views</div>
      {SMART_FILTER_LIST.map(([filter, label]) => (
        <button
          key={filter}
          type="button"
          className={`chip${activeFilter === filter && !activeTag && !activeSite ? " on" : ""}`}
          onClick={() => onSelectFilter(filter)}
        >
          <span>{label}</span>
          <span className="n">{countForFilter(items, filter)}</span>
        </button>
      ))}
      {sites.length > 0 && (
        <>
          <div className="grp">Sites</div>
          {sites.map(({ site, count }) => (
            <button
              key={site}
              type="button"
              className={`chip${activeSite === site ? " on" : ""}`}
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
          <div className="grp row" style={{ paddingRight: "4px" }}>
            <span>Tags</span>
            <span className="sp" />
            <button
              type="button"
              className="tag"
              style={{ fontSize: "10px", padding: "2px 6px" }}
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
                className={`chip${activeTag === tag ? " on" : ""}`}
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
