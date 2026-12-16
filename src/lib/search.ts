import type { FilterType, SortType, StashItem } from "./types";
import { getHostname } from "./url";
import {
  isCurrentlySnoozed,
  isPdfItem,
  isVideoItem,
  sortItems,
} from "./group";

/** Build the denormalized searchText string stored on items. */
export function buildSearchText(parts: {
  text?: string;
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  tags?: string[];
}): string {
  return [
    parts.text ?? "",
    parts.title ?? "",
    parts.description ?? "",
    parts.url ?? "",
    parts.siteName ?? "",
    (parts.tags ?? []).join(" "),
  ]
    .filter(Boolean)
    .join(" ");
}

/** Filter and sort items by library filter, tag, site domain, and search query. */
export function filterItems(
  items: StashItem[],
  opts: {
    filter: FilterType;
    tag: string | null;
    site?: string | null;
    query: string;
    sort: SortType;
  },
): StashItem[] {
  const { filter, tag, site = null, query, sort } = opts;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const now = Date.now();
  const matched = items.filter((item) => {
    if (Boolean(item.trashedAt) !== (filter === "trash")) return false;
    if (filter !== "trash" && item.archived !== (filter === "archived"))
      return false;
    const snoozed = isCurrentlySnoozed(item, now);
    if (filter !== "trash" && filter !== "archived") {
      if (filter === "snoozed") {
        if (!snoozed) return false;
      } else if (snoozed) {
        return false;
      }
    }
    if (filter === "unread" && item.read) return false;
    if (filter === "pinned" && !item.pinned) return false;
    if (filter === "untagged" && item.tags.length > 0) return false;
    if (filter === "videos" && !isVideoItem(item)) return false;
    if (filter === "pdfs" && !isPdfItem(item)) return false;
    if (
      (filter === "link" || filter === "text" || filter === "image") &&
      item.type !== filter
    ) {
      return false;
    }
    if (tag && !item.tags.includes(tag)) return false;
    if (site) {
      if (item.type !== "link" || !item.url) return false;
      if (getHostname(item.url).toLowerCase() !== site.toLowerCase()) {
        return false;
      }
    }
    if (words.length > 0) {
      const haystack = buildSearchText(item).toLowerCase();
      return words.every((w) => haystack.includes(w));
    }
    return true;
  });

  return sortItems(matched, sort, now);
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

/** Split text into plain and matched segments for safe React <mark> rendering. */
export function splitHighlight(text: string, query: string): HighlightSegment[] {
  const words = query.trim().split(/\s+/).filter(Boolean);
  if (!words.length || !text) return [{ text, match: false }];

  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  const lowerWords = new Set(words.map((w) => w.toLowerCase()));

  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      match: lowerWords.has(part.toLowerCase()),
    }));
}
