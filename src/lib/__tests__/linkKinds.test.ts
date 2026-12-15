import { describe, expect, it } from "vitest";
import { detectLinkMeta } from "../linkKinds";

describe("detectLinkMeta", () => {
  it("detects YouTube, GitHub, X, Reddit, npm, Wikipedia, and PDF links", () => {
    expect(detectLinkMeta("https://youtu.be/dQw4w9WgXcQ?t=30")).toMatchObject({
      kind: "youtube",
      ytId: "dQw4w9WgXcQ",
      ytStart: 30,
    });
    expect(
      detectLinkMeta("https://github.com/get-convex/convex-backend"),
    ).toMatchObject({
      kind: "github",
      ghRepo: { owner: "get-convex", repo: "convex-backend" },
    });
    expect(
      detectLinkMeta("https://x.com/convex_dev/status/1234567890"),
    ).toMatchObject({
      kind: "x",
      xPost: { user: "convex_dev", id: "1234567890" },
    });
    expect(detectLinkMeta("https://www.reddit.com/r/reactjs/")).toMatchObject({
      kind: "reddit",
    });
    expect(
      detectLinkMeta("https://www.npmjs.com/package/@convex-dev/auth"),
    ).toMatchObject({
      kind: "npm",
      npmPkg: "@convex-dev/auth",
    });
    expect(
      detectLinkMeta("https://en.wikipedia.org/wiki/Neobrutalism"),
    ).toMatchObject({
      kind: "wikipedia",
      wiki: { lang: "en", title: "Neobrutalism" },
    });
    expect(detectLinkMeta("https://example.com/paper.pdf")).toMatchObject({
      kind: "pdf",
    });
    expect(detectLinkMeta("https://pypi.org/project/fastapi/")).toMatchObject({
      kind: "pypi",
      pypiPkg: "fastapi",
    });
    expect(
      detectLinkMeta("https://news.ycombinator.com/item?id=123456"),
    ).toMatchObject({
      kind: "hn",
      hnId: "123456",
    });
    expect(
      detectLinkMeta("https://stackoverflow.com/questions/11227809/why"),
    ).toMatchObject({
      kind: "stackoverflow",
      soId: "11227809",
    });
    expect(
      detectLinkMeta("https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"),
    ).toMatchObject({
      kind: "spotify",
      spotifyEmbed:
        "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT",
    });
    expect(detectLinkMeta("https://vimeo.com/76979871")).toMatchObject({
      kind: "vimeo",
      vimeoId: "76979871",
    });
    expect(
      detectLinkMeta("https://www.figma.com/design/abc123/My-Design"),
    ).toMatchObject({
      kind: "figma",
    });
  });
});
