import { useCallback, useEffect, useRef, useState } from "react";
import { processImageFile } from "../lib/images";
import {
  drainSharedPayloads,
  type QueuedSave,
} from "../lib/offlineQueue";
import {
  extractInlineTags,
  fallbackTitleFromUrl,
  getHostname,
  isUrl,
  normalizeUrl,
} from "../lib/url";
import type { StashItem } from "../lib/types";

export interface UseCaptureOptions {
  enabled: boolean;
  isOnline: boolean;
  imageStorageEnabled: boolean;
  imagesOwnerOnly?: boolean;
  items: StashItem[];
  createItem: (payload: {
    type: "text" | "link" | "image";
    text: string;
    url?: string;
    title?: string;
    siteName?: string;
    tags: string[];
    imageStorageId?: string;
    imageWidth?: number;
    imageHeight?: number;
    imageBytes?: number;
    previewUrl?: string;
  }) => Promise<{ id: string; duplicate: boolean }>;
  uploadImageBlob: (blob: Blob) => Promise<string>;
  enqueueOffline: (item: QueuedSave) => Promise<void>;
  onToast: (msg: string, actionLabel?: string, onAction?: () => void) => void;
  onItemSaved?: (id: string) => void;
}

/** Handle text, link, image, paste-anywhere, drag-and-drop, and PWA share_target capture. */
export function useCapture({
  enabled,
  isOnline,
  imageStorageEnabled,
  imagesOwnerOnly = false,
  items,
  createItem,
  uploadImageBlob,
  enqueueOffline,
  onToast,
  onItemSaved,
}: UseCaptureOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const captureText = useCallback(
    async (raw: string, customSuccessMsg?: string) => {
      const { cleanText: trimmed, tags: inlineTags } = extractInlineTags(
        raw || "",
      );
      if (!trimmed && inlineTags.length === 0) return;
      if (!enabled) return;

      const now = Date.now();
      if (isUrl(trimmed)) {
        const url = normalizeUrl(trimmed);
        const siteName = getHostname(url);
        const existing = items.find((i) => i.url === url);

        if (!isOnline) {
          if (existing) {
            onToast("Already saved", "Open", () => {
              window.open(url, "_blank", "noopener");
            });
            return;
          }
          const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
          await enqueueOffline({
            localId,
            type: "link",
            text: "",
            url,
            title: fallbackTitleFromUrl(url),
            siteName,
            tags: inlineTags,
            createdAt: now,
          });
          onItemSaved?.(localId);
          onToast("Queued offline ⏳");
          return;
        }

        try {
          const res = await createItem({
            type: "link",
            text: "",
            url,
            siteName,
            tags: inlineTags,
          });
          onItemSaved?.(res.id);
          if (res.duplicate) {
            onToast("Already saved, moved to top", "Open", () => {
              window.open(url, "_blank", "noopener");
            });
          } else {
            onToast(customSuccessMsg ?? "Saved ✓");
          }
        } catch {
          const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
          await enqueueOffline({
            localId,
            type: "link",
            text: "",
            url,
            title: fallbackTitleFromUrl(url),
            siteName,
            tags: inlineTags,
            createdAt: now,
          });
          onItemSaved?.(localId);
          onToast("Queued offline ⏳");
        }
        return;
      }

      // Plain text / checklist note
      const noteText = trimmed || raw.trim();
      if (!isOnline) {
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "text",
          text: noteText,
          tags: inlineTags,
          createdAt: now,
        });
        onItemSaved?.(localId);
        onToast("Queued offline ⏳");
        return;
      }

      try {
        const res = await createItem({
          type: "text",
          text: noteText,
          tags: inlineTags,
        });
        onItemSaved?.(res.id);
        onToast(customSuccessMsg ?? "Saved ✓");
      } catch {
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "text",
          text: noteText,
          tags: inlineTags,
          createdAt: now,
        });
        onItemSaved?.(localId);
        onToast("Queued offline ⏳");
      }
    },
    [enabled, isOnline, items, enqueueOffline, createItem, onToast, onItemSaved],
  );

  const captureImage = useCallback(
    async (file: File, noteText = "") => {
      if (!enabled) return;
      if (!imageStorageEnabled) {
        onToast(
          imagesOwnerOnly
            ? "Image uploads are owner-only on this hosted instance"
            : "Image storage is off (see Settings)",
        );
        return;
      }

      try {
        const processed = await processImageFile(file);
        const now = Date.now();

        if (!isOnline) {
          const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
          await enqueueOffline({
            localId,
            type: "image",
            text: noteText,
            tags: [],
            createdAt: now,
            imageBlob: processed.blob,
            imageWidth: processed.width,
            imageHeight: processed.height,
            imageBytes: processed.bytes,
          });
          onItemSaved?.(localId);
          onToast("Queued offline ⏳");
          return;
        }

        try {
          const storageId = await uploadImageBlob(processed.blob);
          const res = await createItem({
            type: "image",
            text: noteText,
            tags: [],
            imageStorageId: storageId,
            imageWidth: processed.width,
            imageHeight: processed.height,
            imageBytes: processed.bytes,
            previewUrl: processed.previewUrl,
          });
          onItemSaved?.(res.id);
          onToast("Image saved as WebP ✓");
        } catch {
          const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
          await enqueueOffline({
            localId,
            type: "image",
            text: noteText,
            tags: [],
            createdAt: now,
            imageBlob: processed.blob,
            imageWidth: processed.width,
            imageHeight: processed.height,
            imageBytes: processed.bytes,
          });
          onItemSaved?.(localId);
          onToast("Queued offline ⏳");
        }
      } catch (err) {
        onToast(
          err instanceof Error ? err.message : "Couldn’t read that image",
        );
      }
    },
    [
      enabled,
      imageStorageEnabled,
      imagesOwnerOnly,
      isOnline,
      enqueueOffline,
      uploadImageBlob,
      createItem,
      onToast,
      onItemSaved,
    ],
  );

  // Paste anywhere on the page
  useEffect(() => {
    if (!enabled) return;
    const handlePaste = (ev: ClipboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest("input, textarea")) return;
      const files = [...(ev.clipboardData?.files ?? [])];
      const imgFile = files.find((f) => f.type.startsWith("image/"));
      if (imgFile) {
        void captureImage(imgFile);
        return;
      }
      const text = ev.clipboardData?.getData("text") ?? "";
      if (text.trim()) {
        void captureText(text);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enabled, captureImage, captureText]);

  // Global drag and drop
  useEffect(() => {
    if (!enabled) return;

    const hasRelevantData = (dt: DataTransfer | null) =>
      Boolean(
        dt &&
          [...dt.types].some((t) => t === "Files" || t === "text/plain"),
      );

    const onDragEnter = (ev: DragEvent) => {
      if (!hasRelevantData(ev.dataTransfer)) return;
      dragDepthRef.current++;
      setIsDragging(true);
    };
    const onDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setIsDragging(false);
    };
    const onDragEnd = () => {
      dragDepthRef.current = 0;
      setIsDragging(false);
    };
    const onDragOver = (ev: DragEvent) => {
      ev.preventDefault();
    };
    const onDrop = (ev: DragEvent) => {
      ev.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      const dt = ev.dataTransfer;
      if (!dt) return;
      const imgFiles = [...dt.files].filter((f) =>
        f.type.startsWith("image/"),
      );
      if (imgFiles.length > 0) {
        imgFiles.forEach((f) => void captureImage(f));
      } else {
        const text = dt.getData("text");
        if (text.trim()) void captureText(text);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragend", onDragEnd);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragend", onDragEnd);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [enabled, captureImage, captureText]);

  // Drain PWA share_target payloads when opened via /?shared=1
  useEffect(() => {
    if (!enabled) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("shared")) return;

    void drainSharedPayloads().then(async (payloads) => {
      for (const p of payloads) {
        if (p.file) {
          const file =
            p.file instanceof File
              ? p.file
              : new File([p.file], "shared-image.png", {
                  type: p.file.type || "image/png",
                });
          await captureImage(file, [p.title, p.text].filter(Boolean).join(" "));
        } else {
          const candidate =
            p.url ||
            (p.text && isUrl(p.text) ? p.text : undefined) ||
            [p.title, p.text].filter(Boolean).join("\n");
          if (candidate) {
            await captureText(candidate, "Received from share sheet ✓");
          }
        }
      }
      // Clean ?shared=1 from the URL without reloading
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, "", cleanUrl);
    });
  }, [enabled, captureImage, captureText]);

  return { isDragging, captureText, captureImage };
}
