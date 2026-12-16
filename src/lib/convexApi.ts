import { makeFunctionReference } from "convex/server";
import type { ConvexAuthApi } from "@convex-dev/auth/react";
import type { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import type {
  DomainTagRule,
  ItemStatus,
  ItemType,
  KeywordTagRule,
  PublicCollection,
  SortType,
  StashSettings,
  ThemeType,
} from "./types";

export interface ConvexItemDoc {
  _id: string;
  _creationTime: number;
  ownerId: string;
  type: ItemType;
  text: string;
  url?: string;
  title?: string;
  description?: string;
  siteName?: string;
  thumbnailUrl?: string;
  faviconUrl?: string;
  imageStorageId?: string;
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageBytes?: number;
  tags: string[];
  pinned: boolean;
  archived: boolean;
  read: boolean;
  trashedAt?: number;
  snoozedUntil?: number;
  status?: ItemStatus;
  loading?: boolean;
  isSeed?: boolean;
  searchText: string;
  createdAt: number;
  updatedAt: number;
}

export const convexApi = {
  auth: {
    canSignUp: makeFunctionReference<"query", Record<string, never>, boolean>(
      "auth:canSignUp",
    ),
    refreshSession: makeFunctionReference("auth:refreshSession") as ConvexAuthApi["refreshSession"],
    signOut: makeFunctionReference("auth:signOut") as ConvexAuthApi["signOut"],
    isAuthenticated: makeFunctionReference("auth:isAuthenticated") as ConvexAuthApi["isAuthenticated"],
    signInWithUsernamePassword: makeFunctionReference(
      "auth:signInWithUsernamePassword",
    ) as Parameters<typeof useSignInWithUsernamePassword>[0]["signInWithUsernamePassword"],
    signUpWithUsernamePassword: makeFunctionReference(
      "auth:signUpWithUsernamePassword",
    ) as Parameters<typeof useSignUpWithUsernamePassword>[0]["signUpWithUsernamePassword"],
  },
  items: {
    list: makeFunctionReference<
      "query",
      Record<string, never>,
      ConvexItemDoc[]
    >("items:list"),
    search: makeFunctionReference<
      "query",
      { query: string; type?: ItemType; archived?: boolean },
      ConvexItemDoc[]
    >("items:search"),
    create: makeFunctionReference<
      "mutation",
      {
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
        createdAt?: number;
      },
      { id: string; duplicate: boolean }
    >("items:create"),
    update: makeFunctionReference<
      "mutation",
      { id: string; title?: string; text?: string; tags?: string[] },
      null
    >("items:update"),
    setRead: makeFunctionReference<
      "mutation",
      { id: string; read: boolean },
      null
    >("items:setRead"),
    setPinned: makeFunctionReference<
      "mutation",
      { id: string; pinned: boolean },
      null
    >("items:setPinned"),
    setArchived: makeFunctionReference<
      "mutation",
      { id: string; archived: boolean },
      null
    >("items:setArchived"),
    trash: makeFunctionReference<"mutation", { id: string }, null>(
      "items:trash",
    ),
    restore: makeFunctionReference<"mutation", { id: string }, null>(
      "items:restore",
    ),
    purge: makeFunctionReference<"mutation", { id: string }, null>(
      "items:purge",
    ),
    emptyTrash: makeFunctionReference<
      "mutation",
      Record<string, never>,
      null
    >("items:emptyTrash"),
    bulkUpdate: makeFunctionReference<
      "mutation",
      {
        ids: string[];
        action: "pin" | "archive" | "trash" | "addTag";
        tag?: string;
      },
      null
    >("items:bulkUpdate"),
    setSnooze: makeFunctionReference<
      "mutation",
      { id: string; snoozedUntil?: number },
      null
    >("items:setSnooze"),
    setStatus: makeFunctionReference<
      "mutation",
      { id: string; status?: ItemStatus },
      null
    >("items:setStatus"),
    renameTag: makeFunctionReference<
      "mutation",
      { fromTag: string; toTag: string },
      { updated: number }
    >("items:renameTag"),
    deleteTag: makeFunctionReference<
      "mutation",
      { tag: string },
      { updated: number }
    >("items:deleteTag"),
    bulkImport: makeFunctionReference<
      "mutation",
      {
        items: Array<{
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
        }>;
        skipDuplicates?: boolean;
        enrichMissingMetadata?: boolean;
      },
      { imported: number; skipped: number }
    >("items:bulkImport"),
  },
  files: {
    generateUploadUrl: makeFunctionReference<
      "mutation",
      Record<string, never>,
      string
    >("files:generateUploadUrl"),
  },
  settings: {
    get: makeFunctionReference<"query", Record<string, never>, StashSettings>(
      "settings:get",
    ),
    update: makeFunctionReference<
      "mutation",
      {
        imageStorageEnabled?: boolean;
        theme?: ThemeType;
        defaultView?: "list" | "grid";
        sort?: SortType;
        accent?: number;
        customAccent?: string;
        onboardingSeen?: boolean;
        installDismissed?: boolean;
        autoTagEnabled?: boolean;
        domainTagRules?: DomainTagRule[];
        keywordTagRules?: KeywordTagRule[];
        resurfaceEnabled?: boolean;
      },
      null
    >("settings:update"),
  },
  collections: {
    listMine: makeFunctionReference<
      "query",
      Record<string, never>,
      PublicCollection[]
    >("collections:listMine"),
    publish: makeFunctionReference<
      "mutation",
      { tag: string; title?: string },
      { id: string; slug: string }
    >("collections:publish"),
    unpublish: makeFunctionReference<"mutation", { id: string }, null>(
      "collections:unpublish",
    ),
    getPublic: makeFunctionReference<
      "query",
      { slug: string },
      {
        slug: string;
        tag: string;
        title: string;
        createdAt: number;
        items: Array<{
          id: string;
          type: ItemType;
          text: string;
          url?: string;
          title?: string;
          description?: string;
          siteName?: string;
          thumbnailUrl?: string;
          faviconUrl?: string;
          imageUrl?: string;
          tags: string[];
          pinned: boolean;
          status?: ItemStatus;
          createdAt: number;
        }>;
      } | null
    >("collections:getPublic"),
  },
  seed: {
    demo: makeFunctionReference<
      "action",
      Record<string, never>,
      { count: number }
    >("seed:demo"),
    clearDemo: makeFunctionReference<
      "mutation",
      Record<string, never>,
      { removed: number }
    >("seed:clearDemo"),
  },
  users: {
    me: makeFunctionReference<
      "query",
      Record<string, never>,
      { isOwner: boolean } | null
    >("users:me"),
  },
  vault: {
    status: makeFunctionReference<
      "query",
      Record<string, never>,
      { exists: boolean; lastVerifiedAt: number | null } | null
    >("vault:status"),
    getUnlockMaterial: makeFunctionReference<
      "query",
      Record<string, never>,
      {
        kdf: string;
        kdfSalt: string;
        kdfParams: string;
        wrappedDek: string;
        wrappedDekIv: string;
        verifierCiphertext: string;
        verifierIv: string;
      } | null
    >("vault:getUnlockMaterial"),
    setup: makeFunctionReference<
      "mutation",
      {
        kdf: string;
        kdfSalt: string;
        kdfParams: string;
        wrappedDek: string;
        wrappedDekIv: string;
        verifierCiphertext: string;
        verifierIv: string;
      },
      { ok: boolean }
    >("vault:setup"),
    markVerified: makeFunctionReference<
      "mutation",
      Record<string, never>,
      null
    >("vault:markVerified"),
    rotateKey: makeFunctionReference<
      "mutation",
      {
        kdf: string;
        kdfSalt: string;
        kdfParams: string;
        wrappedDek: string;
        wrappedDekIv: string;
        verifierCiphertext: string;
        verifierIv: string;
      },
      null
    >("vault:rotateKey"),
    list: makeFunctionReference<
      "query",
      Record<string, never>,
      Array<{
        id: string;
        ciphertext: string;
        iv: string;
        pinned: boolean;
        trashedAt: number | null;
        createdAt: number;
        updatedAt: number;
      }>
    >("vault:list"),
    create: makeFunctionReference<
      "mutation",
      { ciphertext: string; iv: string; createdAt?: number },
      { id: string }
    >("vault:create"),
    update: makeFunctionReference<
      "mutation",
      { id: string; ciphertext: string; iv: string },
      null
    >("vault:update"),
    setPinned: makeFunctionReference<
      "mutation",
      { id: string; pinned: boolean },
      null
    >("vault:setPinned"),
    trash: makeFunctionReference<"mutation", { id: string }, null>(
      "vault:trash",
    ),
    restore: makeFunctionReference<"mutation", { id: string }, null>(
      "vault:restore",
    ),
    purge: makeFunctionReference<"mutation", { id: string }, null>(
      "vault:purge",
    ),
    emptyTrash: makeFunctionReference<
      "mutation",
      Record<string, never>,
      { removed: number }
    >("vault:emptyTrash"),
    destroy: makeFunctionReference<
      "mutation",
      Record<string, never>,
      { removed: number }
    >("vault:destroy"),
  },
};
