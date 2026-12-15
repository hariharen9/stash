import { describe, expect, it } from "vitest";
import {
  extractYouTubeId,
  formatDuration,
  parseYouTubeStartSeconds,
} from "../youtube";

describe("youtube helpers", () => {
  it("extracts video IDs from watch, youtu.be, shorts, and live URLs", () => {
    expect(extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(extractYouTubeId("https://youtu.be/dQw4w9WgXcQ?t=42")).toBe(
      "dQw4w9WgXcQ",
    );
    expect(extractYouTubeId("https://youtube.com/shorts/abcdefghijk")).toBe(
      "abcdefghijk",
    );
    expect(extractYouTubeId("https://docs.convex.dev/quickstart")).toBeNull();
  });

  it("parses and formats YouTube start timestamps", () => {
    expect(
      parseYouTubeStartSeconds("https://youtu.be/dQw4w9WgXcQ?t=1m30s"),
    ).toBe(90);
    expect(
      parseYouTubeStartSeconds("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=45"),
    ).toBe(45);
    expect(formatDuration(90)).toBe("1:30");
    expect(formatDuration(3665)).toBe("1:01:05");
  });
});
