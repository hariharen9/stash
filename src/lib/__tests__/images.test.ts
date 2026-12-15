import { describe, expect, it } from "vitest";
import {
  fitDimensions,
  MAX_IMAGE_INPUT_BYTES,
  validateImageFile,
} from "../images";

describe("image validation and sizing", () => {
  it("rejects non-images and files over 10 MB", () => {
    expect(validateImageFile({ size: 100, type: "text/plain" })).toMatch(
      /not an image/i,
    );
    expect(
      validateImageFile({
        size: MAX_IMAGE_INPUT_BYTES + 1,
        type: "image/png",
      }),
    ).toMatch(/10 MB/i);
    expect(validateImageFile({ size: 500_000, type: "image/jpeg" })).toBeNull();
  });

  it("fits dimensions proportionally up to 1600px", () => {
    expect(fitDimensions(3200, 1600, 1600)).toEqual({
      width: 1600,
      height: 800,
    });
    expect(fitDimensions(800, 600, 1600)).toEqual({
      width: 800,
      height: 600,
    });
  });
});
