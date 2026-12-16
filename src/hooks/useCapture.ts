import { useCallback, useEffect, useRef, useState } from "react";
import { computeAutoTags } from "../lib/autoTag";
import { processImageFile } from "../lib/images";
import {
  drainSharedPayloads,
  type QueuedSave,
} from "../lib/offlineQueue";
import {
  extractInlineTags,
  extractMultipleUrls,
  extractSingleUrlFromMixedText,
  fallbackTitleFromUrl,
  getHostname,
  isUrl,
  normalizeUrl,
} from "../lib/url";
import type { DomainTagRule, KeywordTagRule, StashItem } from "../lib/types";

export interface UseCaptureOptions {
  enabled: boolean;
  /** When true (e.g. vault view open), page-wide paste/drop capture is disabled. */
  paused?: boolean;
  isOnline: boolean;
  imageStorageEnabled: boolean;
  imagesOwnerOnly?: boolean;
  autoTagEnabled?: boolean;
  domainTagRules?: DomainTagRule[];
  keywordTagRules?: KeywordTagRule[];
  activeProjectTag?: string | null;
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
  onPromptMultiLinks?: (urls: string[], inlineTags: string[], raw: string) => void;
}

/** Handle text, link, image, paste-anywhere, drag-and-drop, and PWA share_target capture. */
export function useCapture({
  enabled,
  paused = false,
  isOnline,
  imageStorageEnabled,
  imagesOwnerOnly = false,
  autoTagEnabled = true,
  domainTagRules = [],
  keywordTagRules = [],
  activeProjectTag = null,
  items,
  createItem,
  uploadImageBlob,
  enqueueOffline,
  onToast,
  onItemSaved,
  onPromptMultiLinks,
}: UseCaptureOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);

  const saveSingleLink = useCallback(
    async (
      url: string,
      inlineTags: string[],
      opts?: { silent?: boolean; customSuccessMsg?: string; noteText?: string },
    ): Promise<"saved" | "duplicate" | "queued"> => {
      const now = Date.now();
      const siteName = getHostname(url);
      const autoTags = computeAutoTags(url, {
        enabled: autoTagEnabled,
        domainRules: domainTagRules,
        keywordRules: keywordTagRules,
        extraText: opts?.noteText,
      });
      const projectTags = activeProjectTag ? [activeProjectTag] : [];
      const mergedTags = [
        ...new Set([...projectTags, ...inlineTags, ...autoTags]),
      ];
      const existing = items.find((i) => i.url === url);

      if (!isOnline) {
        if (existing) {
          if (!opts?.silent) {
            onToast("Already saved", "Open", () => {
              window.open(url, "_blank", "noopener");
            });
          }
          return "duplicate";
        }
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "link",
          text: opts?.noteText ?? "",
          url,
          title: fallbackTitleFromUrl(url),
          siteName,
          tags: mergedTags,
          createdAt: now,
        });
        onItemSaved?.(localId);
        if (!opts?.silent) onToast("Queued offline ⏳");
        return "queued";
      }

      try {
        const res = await createItem({
          type: "link",
          text: opts?.noteText ?? "",
          url,
          siteName,
          tags: mergedTags,
        });
        onItemSaved?.(res.id);
        if (res.duplicate) {
          if (!opts?.silent) {
            onToast("Already saved, moved to top", "Open", () => {
              window.open(url, "_blank", "noopener");
            });
          }
          return "duplicate";
        }
        if (!opts?.silent) onToast(opts?.customSuccessMsg ?? "Saved ✓");
        return "saved";
      } catch {
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "link",
          text: opts?.noteText ?? "",
          url,
          title: fallbackTitleFromUrl(url),
          siteName,
          tags: mergedTags,
          createdAt: now,
        });
        onItemSaved?.(localId);
        if (!opts?.silent) onToast("Queued offline ⏳");
        return "queued";
      }
    },
    [
      autoTagEnabled,
      domainTagRules,
      keywordTagRules,
      activeProjectTag,
      items,
      isOnline,
      enqueueOffline,
      createItem,
      onToast,
      onItemSaved,
    ],
  );

  const captureLinks = useCallback(
    async (urls: string[], inlineTags: string[]) => {
      if (!enabled || urls.length === 0) return;
      let savedCount = 0;
      let queuedCount = 0;
      for (const url of urls) {
        const result = await saveSingleLink(url, inlineTags, { silent: true });
        if (result === "queued") queuedCount++;
        else savedCount++;
      }
      if (queuedCount > 0 && savedCount === 0) {
        onToast(`Queued ${queuedCount} links offline ⏳`);
      } else {
        onToast(`Saved ${urls.length} links ✓`);
      }
    },
    [enabled, saveSingleLink, onToast],
  );

  const captureText = useCallback(
    async (
      raw: string,
      customSuccessMsg?: string,
      options?: { forceNote?: boolean },
    ) => {
      if (!enabled) return;
      if (!options?.forceNote && onPromptMultiLinks) {
        const multi = extractMultipleUrls(raw || "");
        if (multi) {
          onPromptMultiLinks(multi.urls, multi.inlineTags, raw);
          return;
        }
      }

      const { cleanText: trimmed, tags: inlineTags } = extractInlineTags(
        raw || "",
      );
      if (!trimmed && inlineTags.length === 0) return;

      const now = Date.now();
      if (!options?.forceNote && isUrl(trimmed)) {
        const url = normalizeUrl(trimmed);
        await saveSingleLink(url, inlineTags, { customSuccessMsg });
        return;
      }

      // Plain text / checklist note
      const noteText = trimmed || raw.trim();
      const noteTags = activeProjectTag
        ? [...new Set([activeProjectTag, ...inlineTags])]
        : inlineTags;
      if (!isOnline) {
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "text",
          text: noteText,
          tags: noteTags,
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
          tags: noteTags,
        });
        onItemSaved?.(res.id);
        onToast(customSuccessMsg ?? "Saved ✓");
      } catch {
        const localId = `q-${now}-${Math.random().toString(36).slice(2)}`;
        await enqueueOffline({
          localId,
          type: "text",
          text: noteText,
          tags: noteTags,
          createdAt: now,
        });
        onItemSaved?.(localId);
        onToast("Queued offline ⏳");
      }
    },
    [
      enabled,
      isOnline,
      activeProjectTag,
      enqueueOffline,
      createItem,
      onToast,
      onItemSaved,
      onPromptMultiLinks,
      saveSingleLink,
    ],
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
    if (!enabled || paused) return;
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
  }, [enabled, paused, captureImage, captureText]);

  // Global drag and drop
  useEffect(() => {
    if (!enabled || paused) return;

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
  }, [enabled, paused, captureImage, captureText]);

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
          const mixed =
            !p.url && p.text ? extractSingleUrlFromMixedText(p.text) : null;
          if (mixed) {
            await saveSingleLink(mixed.url, [], {
              customSuccessMsg: "Received from share sheet ✓",
              noteText: mixed.noteText || p.title || undefined,
            });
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
      }
      // Clean ?shared=1 from the URL without reloading
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, "", cleanUrl);
    });
  }, [enabled, captureImage, captureText, saveSingleLink]);

  return { isDragging, captureText, captureLinks, captureImage };
}
