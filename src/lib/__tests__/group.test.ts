import { describe, expect, it } from "vitest";
import {
  collectTags,
  countForFilter,
  dayLabel,
  groupItems,
  sortItems,
} from "../group";
import type { StashItem } from "../types";

const makeItem = (overrides: Partial<StashItem>): StashItem => ({
  id: "1",
  type: "text",
  text: "hello",
  tags: [],
  pinned: false,
  archived: false,
  read: true,
  createdAt: 1_700_000_000_000,
  updatedAt: 1_700_000_000_000,
  ...overrides,
});

describe("grouping, counting, and sorting", () => {
  const now = new Date("2026-12-15T12:00:00Z").getTime();
  const yesterday = now - 86_400_000;

  it("formats Today and Yesterday labels", () => {
    expect(dayLabel(now, now)).toBe("Today");
    expect(dayLabel(yesterday, now)).toBe("Yesterday");
  });

  it("puts pinned items first regardless of sort order", () => {
    const items = [
      makeItem({ id: "a", text: "Zebra", createdAt: 200, pinned: false }),
      makeItem({ id: "b", text: "Apple", createdAt: 100, pinned: true }),
    ];
    expect(sortItems(items, "new").map((i) => i.id)).toEqual(["b", "a"]);
    expect(sortItems(items, "old").map((i) => i.id)).toEqual(["b", "a"]);
    expect(sortItems(items, "az").map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("groups pinned into ★ Pinned and others by day or A to Z", () => {
    const items = [
      makeItem({ id: "p", pinned: true, createdAt: yesterday }),
      makeItem({ id: "t", pinned: false, createdAt: now }),
    ];
    const groups = groupItems(items, "new", now);
    expect(groups.map((g) => g.label)).toEqual(["★ Pinned", "Today"]);

    const azGroups = groupItems(items, "az", now);
    expect(azGroups.map((g) => g.label)).toEqual(["★ Pinned", "A to Z"]);
  });

  it("counts filters and collects non-archived, non-trashed tags", () => {
    const items = [
      makeItem({ id: "1", type: "link", read: false, tags: ["dev"] }),
      makeItem({ id: "2", type: "text", pinned: true, tags: ["ideas"] }),
      makeItem({ id: "3", archived: true, tags: ["old"] }),
      makeItem({ id: "4", trashedAt: now, tags: ["gone"] }),
    ];
    expect(countForFilter(items, "all")).toBe(2);
    expect(countForFilter(items, "unread")).toBe(1);
    expect(countForFilter(items, "pinned")).toBe(1);
    expect(countForFilter(items, "archived")).toBe(1);
    expect(countForFilter(items, "trash")).toBe(1);
    expect(collectTags(items)).toEqual(["dev", "ideas"]);
  });
});
