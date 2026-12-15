export const MAX_IMAGE_INPUT_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1600;
export const WEBP_QUALITY = 0.8;

export interface ProcessedImage {
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  bytes: number;
}

/** Validate image file size against the 10 MB limit. */
export function validateImageFile(file: { size: number; type: string }): string | null {
  if (!file.type.startsWith("image/")) {
    return "That file is not an image";
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    return "Image is over 10 MB — pick a smaller one";
  }
  return null;
}

/** Compute target dimensions scaled proportionally so the longest side is at most maxDim. */
export function fitDimensions(
  width: number,
  height: number,
  maxDim = MAX_IMAGE_DIMENSION,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  const ratio = Math.min(1, maxDim / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/** Resize an image file to max 1600 px on the longest side and encode as WebP. */
export async function processImageFile(file: File): Promise<ProcessedImage> {
  const err = validateImageFile(file);
  if (err) throw new Error(err);

  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Couldn’t read that image");
    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Couldn’t encode WebP"))),
        "image/webp",
        WEBP_QUALITY,
      );
    });

    const previewUrl = URL.createObjectURL(blob);
    return { blob, previewUrl, width, height, bytes: blob.size };
  } finally {
    bitmap.close();
  }
}
