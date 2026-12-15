import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { ItemType, StashItem } from "./types";

export interface QueuedSave {
  localId: string;
  type: ItemType;
  text: string;
  url?: string;
  title?: string;
  siteName?: string;
  tags: string[];
  createdAt: number;
  imageBlob?: Blob;
  imageWidth?: number;
  imageHeight?: number;
  imageBytes?: number;
}

export interface SharedPayload {
  id: string;
  title?: string;
  text?: string;
  url?: string;
  file?: File | Blob;
  createdAt: number;
}

interface StashDB extends DBSchema {
  queue: {
    key: string;
    value: QueuedSave;
  };
  cache: {
    key: string;
    value: { id: string; items: StashItem[]; updatedAt: number };
  };
  shares: {
    key: string;
    value: SharedPayload;
  };
}

const DB_NAME = "stash-offline-v1";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<StashDB>> | null = null;

function getDB(): Promise<IDBPDatabase<StashDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StashDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("queue")) {
          db.createObjectStore("queue", { keyPath: "localId" });
        }
        if (!db.objectStoreNames.contains("cache")) {
          db.createObjectStore("cache", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("shares")) {
          db.createObjectStore("shares", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

/** Reset the cached DB handle (used in unit tests). */
export function resetOfflineDbForTest(): void {
  dbPromise = null;
}

/** Add a save operation to the IndexedDB offline queue. */
export async function enqueueSave(item: QueuedSave): Promise<void> {
  const db = await getDB();
  await db.put("queue", item);
}

/** List all pending saves in chronological order. */
export async function listQueuedSaves(): Promise<QueuedSave[]> {
  const db = await getDB();
  const all = await db.getAll("queue");
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

/** Remove a successfully synced save from the queue. */
export async function removeQueuedSave(localId: string): Promise<void> {
  const db = await getDB();
  await db.delete("queue", localId);
}

/** Cache the latest synced items locally for offline reading. */
export async function cacheItems(items: StashItem[]): Promise<void> {
  const db = await getDB();
  await db.put("cache", {
    id: "recent",
    items: items.slice(0, 200),
    updatedAt: Date.now(),
  });
}

/** Load cached items when offline or before Convex hydrates. */
export async function getCachedItems(): Promise<StashItem[]> {
  const db = await getDB();
  const entry = await db.get("cache", "recent");
  return entry?.items ?? [];
}

/** Store a shared payload from the PWA share_target service worker. */
export async function putSharedPayload(payload: SharedPayload): Promise<void> {
  const db = await getDB();
  await db.put("shares", payload);
}

/** Drain all pending shared payloads from the PWA share_target queue. */
export async function drainSharedPayloads(): Promise<SharedPayload[]> {
  const db = await getDB();
  const all = await db.getAll("shares");
  for (const item of all) {
    await db.delete("shares", item.id);
  }
  return all.sort((a, b) => a.createdAt - b.createdAt);
}
