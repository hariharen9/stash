import { detectLinkMeta } from "./linkKinds";
import { getHostname } from "./url";
import type { FilterType, SortType, StashItem } from "./types";

const DAY_MS = 86_400_000;

/** Return true if an item is currently snoozed into the future. */
export function isCurrentlySnoozed(
  item: Pick<StashItem, "snoozedUntil">,
  now = Date.now(),
): boolean {
  return item.snoozedUntil !== undefined && item.snoozedUntil > now;
}

/** Return true if a link item is a video (YouTube or Vimeo). */
export function isVideoItem(item: Pick<StashItem, "type" | "url">): boolean {
  if (item.type !== "link" || !item.url) return false;
  const kind = detectLinkMeta(item.url).kind;
  return kind === "youtube" || kind === "vimeo";
}

/** Return true if a link item is a PDF document. */
export function isPdfItem(item: Pick<StashItem, "type" | "url">): boolean {
  if (item.type !== "link" || !item.url) return false;
  return detectLinkMeta(item.url).kind === "pdf";
}

/** Format a timestamp into "Today", "Yesterday", or a short locale date. */
export function dayLabel(timestamp: number, now = Date.now()): string {
  const d = new Date(timestamp).toDateString();
  if (d === new Date(now).toDateString()) return "Today";
  if (d === new Date(now - DAY_MS).toDateString()) return "Yesterday";
  return new Date(timestamp).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** Format a relative age like "now", "5m", "3h", or "2d". */
export function timeAgo(timestamp: number, now = Date.now()): string {
  const mins = (now - timestamp) / 60_000;
  if (mins < 1) return "now";
  if (mins < 60) return `${Math.floor(mins)}m`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h`;
  return `${Math.floor(mins / 1440)}d`;
}

/** Count items matching a given library filter. */
export function countForFilter(
  items: StashItem[],
  filter: FilterType,
  now = Date.now(),
): number {
  return items.filter((i) => {
    if (filter === "trash") return Boolean(i.trashedAt);
    if (i.trashedAt) return false;
    if (filter === "archived") return i.archived;
    if (i.archived) return false;
    const snoozed = isCurrentlySnoozed(i, now);
    if (filter === "snoozed") return snoozed;
    if (snoozed) return false;
    if (filter === "all") return true;
    if (filter === "pinned") return i.pinned;
    if (filter === "unread") return !i.read;
    if (filter === "untagged") return i.tags.length === 0;
    if (filter === "videos") return isVideoItem(i);
    if (filter === "pdfs") return isPdfItem(i);
    return i.type === filter;
  }).length;
}

/** Collect sorted unique tags from non-archived, non-trashed items. */
export function collectTags(items: StashItem[]): string[] {
  const set = new Set<string>();
  for (const item of items) {
    if (!item.archived && !item.trashedAt) {
      for (const tag of item.tags) set.add(tag);
    }
  }
  return [...set].sort();
}

/** Collect top link domains (e.g. 99acres.com, magicbricks.com) with counts. */
export function collectSites(
  items: StashItem[],
  now = Date.now(),
): Array<{ site: string; count: number }> {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.archived || item.trashedAt || isCurrentlySnoozed(item, now)) {
      continue;
    }
    if (item.type !== "link" || !item.url) continue;
    const host = getHostname(item.url).toLowerCase();
    if (!host) continue;
    counts.set(host, (counts.get(host) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([site, count]) => ({ site, count }))
    .sort((a, b) => b.count - a.count || a.site.localeCompare(b.site));
}

function effectiveTimestamp(item: StashItem, now: number): number {
  if (item.snoozedUntil !== undefined && item.snoozedUntil <= now) {
    return Math.max(item.createdAt, item.snoozedUntil);
  }
  return item.createdAt;
}

/** Sort items with pinned always first, then by the selected sort mode. */
export function sortItems(
  items: StashItem[],
  sort: SortType,
  now = Date.now(),
): StashItem[] {
  return [...items].sort((a, b) => {
    const pinDiff = Number(b.pinned) - Number(a.pinned);
    if (pinDiff !== 0) return pinDiff;
    if (sort === "old") {
      return effectiveTimestamp(a, now) - effectiveTimestamp(b, now);
    }
    if (sort === "az") {
      return (a.title || a.text || "").localeCompare(b.title || b.text || "");
    }
    return effectiveTimestamp(b, now) - effectiveTimestamp(a, now);
  });
}

export interface ItemGroup {
  label: string;
  items: StashItem[];
}

/** Group sorted items into "★ Pinned" and day buckets (or "A to Z"). */
export function groupItems(
  items: StashItem[],
  sort: SortType,
  now = Date.now(),
): ItemGroup[] {
  const map = new Map<string, StashItem[]>();
  for (const item of items) {
    const key = item.pinned
      ? "★ Pinned"
      : sort === "az"
        ? "A to Z"
        : dayLabel(effectiveTimestamp(item, now), now);
    const list = map.get(key);
    if (list) list.push(item);
    else map.set(key, [item]);
  }
  return [...map.entries()].map(([label, list]) => ({ label, items: list }));
}
