import type { ItemType, StashItem } from "./types";

/**
 * Single client-side data layer seam for item content reads and writes.
 *
 * In v1, this passes plaintext content straight through to Convex.
 * In a future Vault release, client-side AES-GCM encryption/decryption
 * wraps this boundary without changing UI components.
 */
export interface CreateItemPayload {
  type: ItemType;
  text: string;
  url?: string;
  title?: string;
  siteName?: string;
  tags: string[];
  imageStorageId?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageBytes?: number;
}

export interface UpdateItemPayload {
  id: string;
  title?: string;
  text?: string;
  tags?: string[];
}

export interface DataLayer {
  decodeItem(raw: StashItem): StashItem;
  encodeCreate(payload: CreateItemPayload): CreateItemPayload;
  encodeUpdate(payload: UpdateItemPayload): UpdateItemPayload;
}

export const plainDataLayer: DataLayer = {
  decodeItem(raw) {
    return raw;
  },
  encodeCreate(payload) {
    return payload;
  },
  encodeUpdate(payload) {
    return payload;
  },
};
