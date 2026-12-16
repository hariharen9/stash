import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { convexApi, type ConvexItemDoc } from "../lib/convexApi";
import { plainDataLayer, type CreateItemPayload } from "../lib/dataLayer";
import { cacheItems, getCachedItems } from "../lib/offlineQueue";
import type { ItemStatus, StashItem } from "../lib/types";

function docToItem(doc: ConvexItemDoc): StashItem {
  return plainDataLayer.decodeItem({
    id: doc._id,
    type: doc.type,
    text: doc.text,
    url: doc.url,
    title: doc.title,
    description: doc.description,
    siteName: doc.siteName,
    thumbnailUrl: doc.thumbnailUrl,
    faviconUrl: doc.faviconUrl,
    imageStorageId: doc.imageStorageId,
    imageUrl: doc.imageUrl,
    imageWidth: doc.imageWidth,
    imageHeight: doc.imageHeight,
    imageBytes: doc.imageBytes,
    tags: doc.tags,
    pinned: doc.pinned,
    archived: doc.archived,
    read: doc.read,
    trashedAt: doc.trashedAt,
    snoozedUntil: doc.snoozedUntil,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    loading: doc.loading,
    isSeed: doc.isSeed,
  });
}

/** Provide real-time Convex items with offline cache fallback and optimistic updates. */
export function useItems(
  isAuthenticated: boolean,
  queuedItems: StashItem[],
) {
  const remoteDocs = useQuery(
    convexApi.items.list,
    isAuthenticated ? {} : "skip",
  );
  const [cached, setCached] = useState<StashItem[]>([]);
  const [optimisticAdds, setOptimisticAdds] = useState<StashItem[]>([]);
  const [optimisticPatches, setOptimisticPatches] = useState<
    Record<string, Partial<StashItem> | "deleted">
  >({});

  const createMutation = useMutation(convexApi.items.create);
  const updateMutation = useMutation(convexApi.items.update);
  const setReadMutation = useMutation(convexApi.items.setRead);
  const setPinnedMutation = useMutation(convexApi.items.setPinned);
  const setArchivedMutation = useMutation(convexApi.items.setArchived);
  const trashMutation = useMutation(convexApi.items.trash);
  const restoreMutation = useMutation(convexApi.items.restore);
  const purgeMutation = useMutation(convexApi.items.purge);
  const emptyTrashMutation = useMutation(convexApi.items.emptyTrash);
  const bulkMutation = useMutation(convexApi.items.bulkUpdate);
  const bulkImportMutation = useMutation(convexApi.items.bulkImport);
  const setSnoozeMutation = useMutation(convexApi.items.setSnooze);
  const setStatusMutation = useMutation(convexApi.items.setStatus);
  const renameTagMutation = useMutation(convexApi.items.renameTag);
  const deleteTagMutation = useMutation(convexApi.items.deleteTag);
  const generateUploadUrl = useMutation(convexApi.files.generateUploadUrl);

  // Load cached items once for instant offline / pre-hydration rendering
  useEffect(() => {
    void getCachedItems().then(setCached);
  }, []);

  // Keep offline cache up-to-date whenever remote items arrive
  useEffect(() => {
    if (!remoteDocs) return;
    const mapped = remoteDocs.map(docToItem);
    setCached(mapped);
    void cacheItems(mapped);
    setOptimisticAdds([]);
    setOptimisticPatches({});
  }, [remoteDocs]);

  const baseItems = useMemo(() => {
    const source = remoteDocs ? remoteDocs.map(docToItem) : cached;
    const merged = [...queuedItems, ...optimisticAdds, ...source];
    return merged
      .filter((item) => optimisticPatches[item.id] !== "deleted")
      .map((item) => {
        const patch = optimisticPatches[item.id];
        return patch && patch !== "deleted" ? { ...item, ...patch } : item;
      });
  }, [remoteDocs, cached, queuedItems, optimisticAdds, optimisticPatches]);

  const createItem = useCallback(
    async (
      payload: CreateItemPayload & { createdAt?: number; previewUrl?: string },
    ): Promise<{ id: string; duplicate: boolean }> => {
      const encoded = plainDataLayer.encodeCreate(payload);
      const now = payload.createdAt ?? Date.now();
      const tempId = `opt-${now}-${Math.random().toString(36).slice(2)}`;

      setOptimisticAdds((prev) => [
        {
          id: tempId,
          type: encoded.type,
          text: encoded.text,
          url: encoded.url,
          title: encoded.title,
          siteName: encoded.siteName,
          imageUrl: payload.previewUrl,
          imageWidth: encoded.imageWidth,
          imageHeight: encoded.imageHeight,
          imageBytes: encoded.imageBytes,
          tags: encoded.tags,
          pinned: false,
          archived: false,
          read: false,
          createdAt: now,
          updatedAt: now,
          loading: encoded.type === "link",
        },
        ...prev,
      ]);

      try {
        const result = await createMutation({
          type: encoded.type,
          text: encoded.text,
          url: encoded.url,
          title: encoded.title,
          siteName: encoded.siteName,
          tags: encoded.tags,
          imageStorageId: encoded.imageStorageId,
          imageWidth: encoded.imageWidth,
          imageHeight: encoded.imageHeight,
          imageBytes: encoded.imageBytes,
          createdAt: payload.createdAt,
        });
        setOptimisticAdds((prev) => prev.filter((x) => x.id !== tempId));
        return result;
      } catch (err) {
        setOptimisticAdds((prev) => prev.filter((x) => x.id !== tempId));
        throw err;
      }
    },
    [createMutation],
  );

  const patchOptimistic = useCallback(
    (id: string, patch: Partial<StashItem> | "deleted") => {
      setOptimisticPatches((prev) => ({ ...prev, [id]: patch }));
    },
    [],
  );

  const updateItem = useCallback(
    async (id: string, patch: { title?: string; text?: string; tags?: string[] }) => {
      const encoded = plainDataLayer.encodeUpdate({ id, ...patch });
      patchOptimistic(id, patch);
      await updateMutation(encoded);
    },
    [patchOptimistic, updateMutation],
  );

  const setRead = useCallback(
    async (id: string, read: boolean) => {
      patchOptimistic(id, { read });
      await setReadMutation({ id, read });
    },
    [patchOptimistic, setReadMutation],
  );

  const setPinned = useCallback(
    async (id: string, pinned: boolean) => {
      patchOptimistic(id, { pinned });
      await setPinnedMutation({ id, pinned });
    },
    [patchOptimistic, setPinnedMutation],
  );

  const setArchived = useCallback(
    async (id: string, archived: boolean) => {
      patchOptimistic(id, { archived });
      await setArchivedMutation({ id, archived });
    },
    [patchOptimistic, setArchivedMutation],
  );

  const trashItem = useCallback(
    async (id: string) => {
      patchOptimistic(id, { trashedAt: Date.now() });
      await trashMutation({ id });
    },
    [patchOptimistic, trashMutation],
  );

  const restoreItem = useCallback(
    async (id: string) => {
      patchOptimistic(id, { trashedAt: undefined });
      await restoreMutation({ id });
    },
    [patchOptimistic, restoreMutation],
  );

  const purgeItem = useCallback(
    async (id: string) => {
      patchOptimistic(id, "deleted");
      await purgeMutation({ id });
    },
    [patchOptimistic, purgeMutation],
  );

  const emptyTrash = useCallback(async () => {
    await emptyTrashMutation({});
  }, [emptyTrashMutation]);

  const bulkUpdate = useCallback(
    async (
      ids: string[],
      action: "pin" | "archive" | "trash" | "addTag",
      tag?: string,
    ) => {
      await bulkMutation({ ids, action, tag });
    },
    [bulkMutation],
  );

  const bulkImport = useCallback(
    async (
      batch: Array<{
        type: "text" | "link";
        text: string;
        url?: string;
        title?: string;
        description?: string;
        siteName?: string;
        tags: string[];
        pinned?: boolean;
        archived?: boolean;
        read?: boolean;
        createdAt?: number;
      }>,
      opts: { skipDuplicates: boolean; enrichMissingMetadata: boolean },
    ) => {
      return await bulkImportMutation({
        items: batch,
        skipDuplicates: opts.skipDuplicates,
        enrichMissingMetadata: opts.enrichMissingMetadata,
      });
    },
    [bulkImportMutation],
  );

  const setSnooze = useCallback(
    async (id: string, snoozedUntil?: number) => {
      patchOptimistic(id, { snoozedUntil });
      await setSnoozeMutation({ id, snoozedUntil });
    },
    [patchOptimistic, setSnoozeMutation],
  );

  const setStatus = useCallback(
    async (id: string, status?: ItemStatus) => {
      patchOptimistic(id, { status });
      await setStatusMutation({ id, status });
    },
    [patchOptimistic, setStatusMutation],
  );

  const renameTag = useCallback(
    async (fromTag: string, toTag: string) => {
      return await renameTagMutation({ fromTag, toTag });
    },
    [renameTagMutation],
  );

  const deleteTag = useCallback(
    async (tag: string) => {
      return await deleteTagMutation({ tag });
    },
    [deleteTagMutation],
  );

  const uploadImageBlob = useCallback(
    async (blob: Blob): Promise<string> => {
      const postUrl = await generateUploadUrl({});
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": blob.type || "image/webp" },
        body: blob,
      });
      if (!res.ok) throw new Error("Image upload failed");
      const { storageId } = (await res.json()) as { storageId: string };
      return storageId;
    },
    [generateUploadUrl],
  );

  return {
    items: baseItems,
    isLoading: isAuthenticated && remoteDocs === undefined && cached.length === 0,
    createItem,
    updateItem,
    setRead,
    setPinned,
    setArchived,
    trashItem,
    restoreItem,
    purgeItem,
    emptyTrash,
    bulkUpdate,
    bulkImport,
    setSnooze,
    setStatus,
    renameTag,
    deleteTag,
    uploadImageBlob,
  };
}
