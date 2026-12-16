import { countForFilter, collectTags } from "../lib/group";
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
  isSelecting: boolean;
  onToggleSelect: () => void;
  onSelectFilter: (filter: FilterType) => void;
  onSelectTag: (tag: string) => void;
  onOpenTagManager: () => void;
}

/** Library filter chips with counts and tag filter chips (horizontal on mobile, sidebar on desktop). */
export function FilterChips({
  items,
  activeFilter,
  activeTag,
  isSelecting,
  onToggleSelect,
  onSelectFilter,
  onSelectTag,
  onOpenTagManager,
}: FilterChipsProps) {
  const tags = collectTags(items);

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
          className={`chip${activeFilter === filter && !activeTag ? " on" : ""}`}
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
          className={`chip${activeFilter === filter && !activeTag ? " on" : ""}`}
          onClick={() => onSelectFilter(filter)}
        >
          <span>{label}</span>
          <span className="n">{countForFilter(items, filter)}</span>
        </button>
      ))}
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
