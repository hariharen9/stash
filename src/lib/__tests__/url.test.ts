import { describe, expect, it } from "vitest";
import {
  extractInlineTags,
  fallbackTitleFromUrl,
  getHostname,
  isUrl,
  normalizeUrl,
} from "../url";

describe("url helpers", () => {
  it("detects valid URLs with or without scheme", () => {
    expect(isUrl("https://docs.convex.dev/quickstart")).toBe(true);
    expect(isUrl("nextjs.org/docs")).toBe(true);
    expect(isUrl("example.com")).toBe(true);
    expect(isUrl("hello world")).toBe(false);
    expect(isUrl("just a note")).toBe(false);
    expect(isUrl("")).toBe(false);
  });

  it("normalizes missing scheme to https://", () => {
    expect(normalizeUrl("nextjs.org/docs")).toBe("https://nextjs.org/docs");
    expect(normalizeUrl("http://example.com")).toBe("http://example.com");
  });

  it("extracts clean hostname without www.", () => {
    expect(getHostname("https://www.youtube.com/watch?v=1")).toBe("youtube.com");
    expect(getHostname("https://docs.convex.dev/")).toBe("docs.convex.dev");
  });

  it("derives readable fallback title from URL", () => {
    expect(fallbackTitleFromUrl("https://example.com/hello-world_post")).toBe(
      "Hello world post",
    );
    expect(fallbackTitleFromUrl("https://example.com/")).toBe("example.com");
  });

  it("extracts standalone #tags without breaking URL fragments", () => {
    expect(extractInlineTags("https://react.dev/learn#hooks #dev #react")).toEqual({
      cleanText: "https://react.dev/learn#hooks",
      tags: ["dev", "react"],
    });
    expect(extractInlineTags("Buy milk\n- [ ] eggs #groceries")).toEqual({
      cleanText: "Buy milk\n- [ ] eggs",
      tags: ["groceries"],
    });
  });
});
