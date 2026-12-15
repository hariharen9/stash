import { describe, expect, it } from "vitest";
import { filterItems, splitHighlight } from "../search";
import type { StashItem } from "../types";

const item = (overrides: Partial<StashItem>): StashItem => ({
  id: "1",
  type: "text",
  text: "hello",
  tags: [],
  pinned: false,
  archived: false,
  read: true,
  createdAt: 1000,
  updatedAt: 1000,
  ...overrides,
});

describe("search and highlight", () => {
  it("matches multi-word queries across title, text, url, and tags", () => {
    const items = [
      item({
        id: "1",
        type: "link",
        title: "Convex quickstart",
        url: "https://docs.convex.dev",
        tags: ["dev"],
      }),
      item({ id: "2", text: "Packing list", tags: ["travel"] }),
    ];

    const res = filterItems(items, {
      filter: "all",
      tag: null,
      query: "convex dev",
      sort: "new",
    });
    expect(res.map((i) => i.id)).toEqual(["1"]);
  });

  it("splits highlight segments safely", () => {
    const segs = splitHighlight("Convex quickstart guide", "convex");
    expect(segs).toEqual([
      { text: "Convex", match: true },
      { text: " quickstart guide", match: false },
    ]);
  });
});
