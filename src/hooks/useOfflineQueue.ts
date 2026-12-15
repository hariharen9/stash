import { useCallback, useEffect, useRef, useState } from "react";
import {
  enqueueSave,
  listQueuedSaves,
  removeQueuedSave,
  type QueuedSave,
} from "../lib/offlineQueue";
import type { StashItem } from "../lib/types";

/** Convert a queued save into a displayable StashItem with pending=true. */
export function queuedSaveToItem(q: QueuedSave): StashItem {
  return {
    id: q.localId,
    type: q.type,
    text: q.text,
    url: q.url,
    title: q.title,
    siteName: q.siteName,
    imageWidth: q.imageWidth,
    imageHeight: q.imageHeight,
    imageBytes: q.imageBytes,
    imageUrl: q.imageBlob ? URL.createObjectURL(q.imageBlob) : undefined,
    tags: q.tags,
    pinned: false,
    archived: false,
    read: false,
    createdAt: q.createdAt,
    updatedAt: q.createdAt,
    pending: true,
  };
}

export interface UseOfflineQueueOptions {
  enabled: boolean;
  onSyncItem: (item: QueuedSave) => Promise<void>;
  onSynced?: (count: number) => void;
}

/** Manage online/offline state and an IndexedDB-backed queue of pending saves. */
export function useOfflineQueue({
  enabled,
  onSyncItem,
  onSynced,
}: UseOfflineQueueOptions) {
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [manualOffline, setManualOffline] = useState(false);
  const [queued, setQueued] = useState<QueuedSave[]>([]);
  const flushingRef = useRef(false);

  const isOnline = browserOnline && !manualOffline;

  const reloadQueue = useCallback(async () => {
    const items = await listQueuedSaves();
    setQueued(items);
  }, []);

  useEffect(() => {
    void reloadQueue();
  }, [reloadQueue]);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const flush = useCallback(async () => {
    if (!enabled || !browserOnline || manualOffline || flushingRef.current) return;
    flushingRef.current = true;
    try {
      const pending = await listQueuedSaves();
      if (pending.length === 0) return;

      let syncedCount = 0;
      for (const item of pending) {
        if (!navigator.onLine) break;
        try {
          await onSyncItem(item);
          await removeQueuedSave(item.localId);
          syncedCount++;
        } catch {
          // Stop flushing on transient network/auth error; retry next online event
          break;
        }
      }
      await reloadQueue();
      if (syncedCount > 0) {
        onSynced?.(syncedCount);
      }
    } finally {
      flushingRef.current = false;
    }
  }, [enabled, browserOnline, manualOffline, onSyncItem, onSynced, reloadQueue]);

  useEffect(() => {
    if (isOnline && enabled && queued.length > 0) {
      void flush();
    }
  }, [isOnline, enabled, queued.length, flush]);

  const enqueue = useCallback(
    async (item: QueuedSave) => {
      await enqueueSave(item);
      await reloadQueue();
    },
    [reloadQueue],
  );

  const toggleManualOffline = useCallback(() => {
    setManualOffline((prev) => !prev);
  }, []);

  return {
    isOnline,
    manualOffline,
    toggleManualOffline,
    queued,
    enqueue,
    flush,
  };
}
