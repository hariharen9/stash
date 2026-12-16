import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { convexApi } from "../lib/convexApi";
import {
  createVaultMaterial,
  decryptVaultPayload,
  encryptVaultPayload,
  rewrapVaultDek,
  unwrapVaultDekBytes,
  type VaultPayload,
} from "../lib/vaultCrypto";
import {
  extractInlineTags,
  fallbackTitleFromUrl,
  getHostname,
  isUrl,
  normalizeUrl,
} from "../lib/url";
import type { FilterType, SortType, StashItem } from "../lib/types";

interface VaultItemDoc {
  id: string;
  ciphertext: string;
  iv: string;
  pinned: boolean;
  trashedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface VaultItem extends StashItem {
  vaultId: string;
}

const AUTO_LOCK_MS = 5 * 60 * 1000;

function payloadToItem(doc: VaultItemDoc, payload: VaultPayload): VaultItem {
  return {
    id: doc.id,
    vaultId: doc.id,
    type: payload.type,
    text: payload.text ?? "",
    url: payload.url,
    title: payload.title,
    siteName: payload.siteName,
    tags: payload.tags ?? [],
    pinned: doc.pinned,
    archived: false,
    read: true,
    trashedAt: doc.trashedAt ?? undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}



/**
 * Encrypted vault hook: manages setup, unlock with passphrase, encrypted CRUD,
 * auto-lock, and client-side search over decrypted items. Server never sees plaintext.
 */
export function useVault(isAuthenticated: boolean) {
  const vaultStatus = useQuery(
    convexApi.vault.status,
    isAuthenticated ? {} : "skip",
  );
  const unlockMaterial = useQuery(
    convexApi.vault.getUnlockMaterial,
    isAuthenticated ? {} : "skip",
  );
  const remoteDocs = useQuery(
    convexApi.vault.list,
    isAuthenticated ? {} : "skip",
  );

  const setupMutation = useMutation(convexApi.vault.setup);
  const markVerifiedMutation = useMutation(convexApi.vault.markVerified);
  const rotateKeyMutation = useMutation(convexApi.vault.rotateKey);
  const createMutation = useMutation(convexApi.vault.create);
  const updateMutation = useMutation(convexApi.vault.update);
  const setPinnedMutation = useMutation(convexApi.vault.setPinned);
  const trashMutation = useMutation(convexApi.vault.trash);
  const restoreMutation = useMutation(convexApi.vault.restore);
  const purgeMutation = useMutation(convexApi.vault.purge);
  const emptyTrashMutation = useMutation(convexApi.vault.emptyTrash);
  const destroyMutation = useMutation(convexApi.vault.destroy);

  const [dek, setDek] = useState<Uint8Array | null>(null);
  const [items, setItems] = useState<VaultItem[]>([]);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoLockTimerRef = useRef<number | null>(null);
  const dekRef = useRef<Uint8Array | null>(null);

  dekRef.current = dek;

  const exists = vaultStatus?.exists ?? false;

  const lock = useCallback(() => {
    setDek(null);
    setItems([]);
    setError(null);
  }, []);

  const touchActivity = useCallback(() => {
    if (autoLockTimerRef.current) window.clearTimeout(autoLockTimerRef.current);
    if (!dekRef.current) return;
    autoLockTimerRef.current = window.setTimeout(() => {
      setDek(null);
      setItems([]);
    }, AUTO_LOCK_MS);
  }, []);

  useEffect(() => {
    if (!dek) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        setDek(null);
        setItems([]);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    touchActivity();
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      if (autoLockTimerRef.current) {
        window.clearTimeout(autoLockTimerRef.current);
      }
    };
  }, [dek, touchActivity]);

  useEffect(() => {
    if (!dek || !remoteDocs) return;
    let cancelled = false;
    void (async () => {
      const decoded: VaultItem[] = [];
      for (const doc of remoteDocs) {
        try {
          const payload = await decryptVaultPayload(
            dek,
            doc.ciphertext,
            doc.iv,
          );
          decoded.push(payloadToItem(doc, payload));
        } catch {
          // Skip items encrypted with a different key
        }
      }
      if (!cancelled) setItems(decoded);
    })();
    return () => {
      cancelled = true;
    };
  }, [dek, remoteDocs]);

  const setupVault = useCallback(
    async (passphrase: string): Promise<boolean> => {
      if (passphrase.length < 6) {
        setError("Passphrase must be at least 6 characters");
        return false;
      }
      setIsBusy(true);
      setError(null);
      try {
        const { material, dekRaw } = await createVaultMaterial(passphrase);
        await setupMutation({
          kdf: material.kdf,
          kdfSalt: material.kdfSalt,
          kdfParams: material.kdfParams,
          wrappedDek: material.wrappedDek,
          wrappedDekIv: material.wrappedDekIv,
          verifierCiphertext: material.verifierCiphertext,
          verifierIv: material.verifierIv,
        });
        setDek(dekRaw);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create vault");
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [setupMutation],
  );

  const unlock = useCallback(
    async (passphrase: string): Promise<boolean> => {
      if (!unlockMaterial) {
        setError("Vault material not loaded yet");
        return false;
      }
      setIsBusy(true);
      setError(null);
      try {
        const rawDek = await unwrapVaultDekBytes(passphrase, unlockMaterial);
        if (!rawDek) {
          setError("Wrong passphrase");
          return false;
        }
        await markVerifiedMutation({});
        setDek(rawDek);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not unlock vault");
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [markVerifiedMutation, unlockMaterial],
  );

  const changePassphrase = useCallback(
    async (newPassphrase: string): Promise<boolean> => {
      if (!dek) {
        setError("Unlock vault first");
        return false;
      }
      if (newPassphrase.length < 6) {
        setError("Passphrase must be at least 6 characters");
        return false;
      }
      setIsBusy(true);
      setError(null);
      try {
        const material = await rewrapVaultDek(dek, newPassphrase);
        await rotateKeyMutation({
          kdf: material.kdf,
          kdfSalt: material.kdfSalt,
          kdfParams: material.kdfParams,
          wrappedDek: material.wrappedDek,
          wrappedDekIv: material.wrappedDekIv,
          verifierCiphertext: material.verifierCiphertext,
          verifierIv: material.verifierIv,
        });
        return true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not change passphrase",
        );
        return false;
      } finally {
        setIsBusy(false);
      }
    },
    [dek, rotateKeyMutation],
  );

  const createVaultItem = useCallback(
    async (input: {
      type?: "link" | "text";
      text: string;
      url?: string;
      title?: string;
      tags?: string[];
      createdAt?: number;
    }): Promise<{ id: string }> => {
      if (!dek) throw new Error("Vault is locked");
      const { cleanText, tags: inlineTags } = extractInlineTags(
        input.text ?? "",
      );
      const detectedUrl =
        input.url ??
        (cleanText && isUrl(cleanText) ? normalizeUrl(cleanText) : undefined);
      const type = input.type ?? (detectedUrl ? "link" : "text");
      const siteName = detectedUrl ? getHostname(detectedUrl) : undefined;
      const title =
        input.title ??
        (type === "link" && detectedUrl
          ? fallbackTitleFromUrl(detectedUrl)
          : undefined);
      const mergedTags = [
        ...new Set([...(input.tags ?? []), ...inlineTags]),
      ];
      const payload: VaultPayload = {
        v: 1,
        type,
        text: type === "link" && cleanText === detectedUrl ? "" : cleanText,
        url: detectedUrl,
        title,
        siteName,
        tags: mergedTags,
      };
      const encrypted = await encryptVaultPayload(dek, payload);
      const res = await createMutation({
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        createdAt: input.createdAt,
      });
      touchActivity();
      return res;
    },
    [createMutation, dek, touchActivity],
  );

  const updateVaultItem = useCallback(
    async (
      id: string,
      patch: { title?: string; text?: string; url?: string; tags?: string[] },
    ): Promise<void> => {
      if (!dek) throw new Error("Vault is locked");
      const current = items.find((i) => i.id === id);
      if (!current) throw new Error("Vault item not found");
      const payload: VaultPayload = {
        v: 1,
        type: current.type,
        text: patch.text ?? current.text,
        url: patch.url ?? current.url,
        title: patch.title ?? current.title,
        siteName: current.siteName,
        tags: patch.tags ?? current.tags,
      };
      const encrypted = await encryptVaultPayload(dek, payload);
      await updateMutation({
        id,
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
      });
      touchActivity();
    },
    [dek, items, touchActivity, updateMutation],
  );

  const setVaultPinned = useCallback(
    async (id: string, pinned: boolean) => {
      await setPinnedMutation({ id, pinned });
      touchActivity();
    },
    [setPinnedMutation, touchActivity],
  );

  const trashVaultItem = useCallback(
    async (id: string) => {
      await trashMutation({ id });
      touchActivity();
    },
    [trashMutation, touchActivity],
  );

  const restoreVaultItem = useCallback(
    async (id: string) => {
      await restoreMutation({ id });
      touchActivity();
    },
    [restoreMutation, touchActivity],
  );

  const purgeVaultItem = useCallback(
    async (id: string) => {
      await purgeMutation({ id });
      touchActivity();
    },
    [purgeMutation, touchActivity],
  );

  const emptyVaultTrash = useCallback(async () => {
    await emptyTrashMutation({});
    touchActivity();
  }, [emptyTrashMutation, touchActivity]);

  const destroyVault = useCallback(async () => {
    await destroyMutation({});
    lock();
  }, [destroyMutation, lock]);

  const filterVaultItems = useCallback(
    (opts: {
      filter: FilterType | "all";
      query: string;
      tag: string | null;
      sort: SortType;
    }): VaultItem[] => {
      const words = opts.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const matched = items.filter((item) => {
        const isTrashed = Boolean(item.trashedAt);
        if (opts.filter === "trash") {
          if (!isTrashed) return false;
        } else if (isTrashed) {
          return false;
        }
        if (
          opts.filter === "link" ||
          opts.filter === "text" ||
          opts.filter === "image"
        ) {
          if (item.type !== opts.filter) return false;
        }
        if (opts.filter === "unread" && item.read) return false;
        if (opts.filter === "pinned" && !item.pinned) return false;
        if (opts.tag && !item.tags.includes(opts.tag)) return false;
        if (words.length > 0) {
          const haystack = [
            item.text,
            item.title ?? "",
            item.url ?? "",
            item.siteName ?? "",
            item.tags.join(" "),
          ]
            .join(" ")
            .toLowerCase();
          return words.every((w) => haystack.includes(w));
        }
        return true;
      });
      return [...matched].sort((a, b) => {
        const pinDiff = Number(b.pinned) - Number(a.pinned);
        if (pinDiff !== 0) return pinDiff;
        if (opts.sort === "old") return a.createdAt - b.createdAt;
        if (opts.sort === "az") {
          return (a.title || a.text).localeCompare(b.title || b.text);
        }
        return b.createdAt - a.createdAt;
      });
    },
    [items],
  );

  const vaultTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (!item.trashedAt) for (const tag of item.tags) set.add(tag);
    }
    return [...set].sort();
  }, [items]);

  return {
    isConfigured: exists,
    isUnlocked: dek !== null,
    items,
    tags: vaultTags,
    isBusy,
    error,
    clearError: () => setError(null),
    setupVault,
    unlock,
    lock,
    changePassphrase,
    createVaultItem,
    updateVaultItem,
    setPinned: setVaultPinned,
    trash: trashVaultItem,
    restore: restoreVaultItem,
    purge: purgeVaultItem,
    emptyTrash: emptyVaultTrash,
    destroyVault,
    filterItems: filterVaultItems,
  };
}
