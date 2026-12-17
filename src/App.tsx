import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import Lenis from "lenis";
import { AuthScreen } from "./components/AuthScreen";
import { BulkBar } from "./components/BulkBar";
import { CaptureBar } from "./components/CaptureBar";
import { ContextMenu } from "./components/ContextMenu";
import { DropOverlay } from "./components/DropOverlay";
import { Header } from "./components/Header";
import { InstallBanner } from "./components/InstallBanner";
import type { CardAction } from "./components/ItemCard";
import { NotFoundPage } from "./components/NotFoundPage";
import { PublicCollectionView } from "./components/PublicCollectionView";
import { Sheet } from "./components/Sheet";
import { Sidebar } from "./components/Sidebar";
import { Timeline } from "./components/Timeline";
import { Toast, type ToastState } from "./components/Toast";
import { VaultView } from "./components/VaultView";
import { useCapture } from "./hooks/useCapture";
import { useHotkeys } from "./hooks/useHotkeys";
import { useItems } from "./hooks/useItems";
import { useVault } from "./hooks/useVault";
import {
  queuedSaveToItem,
  useOfflineQueue,
} from "./hooks/useOfflineQueue";
import { useSettings } from "./hooks/useSettings";
import { convexApi } from "./lib/convexApi";
import { collectSites, collectTags, countForFilter } from "./lib/group";
import type { QueuedSave } from "./lib/offlineQueue";
import { filterItems } from "./lib/search";
import {
  FILTER_LIST,
  SMART_FILTER_LIST,
  type FilterType,
  type ItemStatus,
  type StashItem,
} from "./lib/types";
import { CommandPalette, type PaletteCommand } from "./sheets/CommandPalette";
import { DetailSheet } from "./sheets/DetailSheet";
import { EditSheet } from "./sheets/EditSheet";
import { Help } from "./sheets/Help";
import { ImportExportSheet } from "./sheets/ImportExportSheet";
import { Onboarding } from "./sheets/Onboarding";
import { SettingsSheet } from "./sheets/SettingsSheet";
import { TagManagerSheet } from "./sheets/TagManagerSheet";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

type ActiveSheet =
  | { kind: "detail"; itemId: string }
  | { kind: "edit"; itemId: string }
  | { kind: "lightbox"; itemId: string }
  | { kind: "settings" }
  | { kind: "importExport"; tab: "import" | "export" }
  | { kind: "tagManager" }
  | { kind: "mobileFilters" }
  | { kind: "snooze"; itemId: string }
  | { kind: "multiLinks"; urls: string[]; inlineTags: string[]; raw: string }
  | { kind: "palette" }
  | { kind: "help" }
  | { kind: "onboarding" }
  | { kind: "bulkTag"; ids: string[] }
  | {
      kind: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => void;
    }
  | null;

function getSnoozePresets(now = Date.now()) {
  const atNineAm = (d: Date) => {
    d.setHours(9, 0, 0, 0);
    return d.getTime();
  };
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const weekend = new Date(now);
  const daysToSat = (6 - weekend.getDay() + 7) % 7 || 7;
  weekend.setDate(weekend.getDate() + daysToSat);

  const nextMon = new Date(now);
  const daysToMon = (1 - nextMon.getDay() + 7) % 7 || 7;
  nextMon.setDate(nextMon.getDate() + daysToMon);

  return [
    { label: "Tomorrow (9:00 AM)", ts: atNineAm(tomorrow) },
    { label: "This Weekend (Sat 9:00 AM)", ts: atNineAm(weekend) },
    { label: "Next Monday (9:00 AM)", ts: atNineAm(nextMon) },
  ];
}

export function App() {
  const pathname =
    typeof window !== "undefined" ? window.location.pathname : "/";
  const publicMatch = pathname.match(/^\/s\/([a-z0-9]+)$/i);
  if (publicMatch) {
    return <PublicCollectionView slug={publicMatch[1]} />;
  }

  if (pathname !== "/" && pathname !== "/index.html" && pathname !== "/share") {
    return <NotFoundPage />;
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const { isLoading: authLoading, isAuthenticated } = useConvexAuth();
  const { signOut } = useAuthActions();
  const hasConvexUrl = Boolean(import.meta.env.VITE_CONVEX_URL);
  const [backendTimedOut, setBackendTimedOut] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      setBackendTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => setBackendTimedOut(true), 5000);
    return () => window.clearTimeout(timer);
  }, [authLoading]);

  const [filter, setFilter] = useState<FilterType>("all");
  const [tag, setTag] = useState<string | null>(null);
  const [site, setSite] = useState<string | null>(null);
  const [activeProjectTag, setActiveProjectTag] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<"cards" | "table">("cards");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [animatedIds, setAnimatedIds] = useState<Set<string>>(() => new Set());
  const [resurfaceDismissed, setResurfaceDismissed] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem("stash-resurface-dismissed") ===
        new Date().toDateString()
      );
    } catch {
      return false;
    }
  });
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [ctxMenu, setCtxMenu] = useState<{
    item: StashItem;
    x: number;
    y: number;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [bulkTagInput, setBulkTagInput] = useState("");
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultQuery, setVaultQuery] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const focusedCardIdRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const initialAnimDoneRef = useRef(false);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, actionLabel, onAction });
      toastTimerRef.current = window.setTimeout(
        () => setToast(null),
        actionLabel ? 5000 : 2200,
      );
    },
    [],
  );

  const { settings, settingsLoaded, updateSettings } =
    useSettings(isAuthenticated);
  const vault = useVault(isAuthenticated);
  const { createVaultItem } = vault;
  const handleVaultCreate = useCallback(
    async (input: { text: string; type?: "link" | "text"; tags?: string[] }) => {
      try {
        await createVaultItem(input);
        showToast("Saved to vault");
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Couldn’t save to vault",
        );
      }
    },
    [createVaultItem, showToast],
  );
  const me = useQuery(convexApi.users.me, isAuthenticated ? {} : "skip");
  const isOwner = me?.isOwner ?? false;
  const imagesOwnerOnly = me !== undefined && !isOwner;
  const canUploadImages = isOwner && settings.imageStorageEnabled;

  // Direct Convex mutations used when flushing the offline queue
  const rawCreateMutation = useMutation(convexApi.items.create);
  const rawGenerateUploadUrl = useMutation(convexApi.files.generateUploadUrl);
  const seedDemoAction = useAction(convexApi.seed.demo);
  const clearDemoMutation = useMutation(convexApi.seed.clearDemo);
  const myCollections = useQuery(
    convexApi.collections.listMine,
    isAuthenticated ? {} : "skip",
  );
  const publishCollectionMutation = useMutation(convexApi.collections.publish);
  const unpublishCollectionMutation = useMutation(
    convexApi.collections.unpublish,
  );

  const handleLoadSamples = useCallback(async () => {
    try {
      const res = await seedDemoAction({});
      showToast(`Loaded ${res.count} sample items ✓`);
    } catch {
      showToast("Couldn’t load sample items");
    }
  }, [seedDemoAction, showToast]);

  const handleUnloadSamples = useCallback(async () => {
    try {
      const res = await clearDemoMutation({});
      showToast(`Removed ${res.removed} sample items ✓`);
    } catch {
      showToast("Couldn’t unload sample items");
    }
  }, [clearDemoMutation, showToast]);

  const syncQueuedItem = useCallback(
    async (queued: QueuedSave) => {
      let imageStorageId: string | undefined;
      if (queued.type === "image" && queued.imageBlob) {
        const postUrl = await rawGenerateUploadUrl({});
        const res = await fetch(postUrl, {
          method: "POST",
          headers: { "Content-Type": queued.imageBlob.type || "image/webp" },
          body: queued.imageBlob,
        });
        if (!res.ok) throw new Error("Upload failed");
        const data = (await res.json()) as { storageId: string };
        imageStorageId = data.storageId;
      }

      await rawCreateMutation({
        type: queued.type,
        text: queued.text,
        url: queued.url,
        title: queued.title,
        siteName: queued.siteName,
        tags: queued.tags,
        imageStorageId,
        imageWidth: queued.imageWidth,
        imageHeight: queued.imageHeight,
        imageBytes: queued.imageBytes,
        createdAt: queued.createdAt,
      });
    },
    [rawCreateMutation, rawGenerateUploadUrl],
  );

  const { isOnline, toggleManualOffline, queued, enqueue } = useOfflineQueue({
    enabled: isAuthenticated,
    onSyncItem: syncQueuedItem,
    onSynced: (count) => {
      showToast(
        `Synced ${count} queued ${count > 1 ? "saves" : "save"} ✓`,
      );
    },
  });

  const queuedItems = useMemo(() => queued.map(queuedSaveToItem), [queued]);

  const {
    items,
    isLoading: itemsLoading,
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
  } = useItems(isAuthenticated, queuedItems);

  // Stagger initial card pop-in once on load, then clear
  useEffect(() => {
    if (!initialAnimDoneRef.current && items.length > 0) {
      initialAnimDoneRef.current = true;
      setAnimatedIds(new Set(items.map((i) => i.id)));
      const t = window.setTimeout(() => setAnimatedIds(new Set()), 600);
      return () => window.clearTimeout(t);
    }
  }, [items]);

  // Show onboarding on first run (wait until remote settings finish loading)
  useEffect(() => {
    if (isAuthenticated && settingsLoaded && !settings.onboardingSeen) {
      setActiveSheet((cur) => cur ?? { kind: "onboarding" });
    }
  }, [isAuthenticated, settingsLoaded, settings.onboardingSeen]);

  // Lenis smooth scroll (disabled when user prefers reduced motion)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      prevent: (node) =>
        Boolean(node.closest(".sheet, .chips, .ctx, textarea, .cap-area")),
    });
    return () => lenis.destroy();
  }, []);

  // Header scroll shadow
  useEffect(() => {
    const onScroll = () => {
      document.body.classList.toggle("sc", window.scrollY > 6);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Capture beforeinstallprompt for PWA install banner
  useEffect(() => {
    const onBeforeInstall = (ev: Event) => {
      ev.preventDefault();
      deferredPromptRef.current = ev as BeforeInstallPromptEvent;
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const markAnimated = useCallback((id: string) => {
    setAnimatedIds(new Set([id]));
    window.setTimeout(() => setAnimatedIds(new Set()), 550);
  }, []);

  const { isDragging, captureText, captureLinks, captureImage } = useCapture({
    enabled: isAuthenticated,
    paused: vaultOpen,
    isOnline,
    imageStorageEnabled: canUploadImages,
    imagesOwnerOnly,
    autoTagEnabled: settings.autoTagEnabled,
    domainTagRules: settings.domainTagRules,
    keywordTagRules: settings.keywordTagRules,
    activeProjectTag,
    items,
    createItem,
    uploadImageBlob,
    enqueueOffline: enqueue,
    onToast: showToast,
    onItemSaved: markAnimated,
    onPromptMultiLinks: (urls, inlineTags, raw) => {
      setActiveSheet({ kind: "multiLinks", urls, inlineTags, raw });
    },
  });

  const visibleItems = useMemo(
    () =>
      filterItems(items, {
        filter,
        tag,
        site,
        query,
        sort: settings.sort,
      }),
    [items, filter, tag, site, query, settings.sort],
  );

  const existingTags = useMemo(() => collectTags(items), [items]);

  const copyItem = useCallback(
    async (item: StashItem) => {
      try {
        if (item.type === "image" && item.imageUrl) {
          const res = await fetch(item.imageUrl);
          const blob = await res.blob();
          await navigator.clipboard.write([
            new ClipboardItem({ [blob.type]: blob }),
          ]);
          showToast("Image copied ⧉");
          return;
        }
        await navigator.clipboard.writeText(
          item.type === "link" ? item.url ?? "" : item.text,
        );
        showToast("Copied ⧉");
      } catch {
        showToast("Copy blocked in this browser");
      }
    },
    [showToast],
  );

  const handleCardAction = useCallback(
    (action: CardAction | "select", item: StashItem) => {
      if (action === "select") {
        setSelectedIds(new Set([item.id]));
        return;
      }
      if (action === "copy") {
        void copyItem(item);
      } else if (action === "open" && item.url) {
        void setRead(item.id, true);
        window.open(item.url, "_blank", "noopener");
      } else if (action === "read") {
        void setRead(item.id, !item.read);
      } else if (action === "pin") {
        markAnimated(item.id);
        void setPinned(item.id, !item.pinned);
      } else if (action === "snooze") {
        setActiveSheet({ kind: "snooze", itemId: item.id });
      } else if (action === "arch") {
        const nextArchived = !item.archived;
        void setArchived(item.id, nextArchived);
        showToast(nextArchived ? "Archived" : "Restored");
      } else if (action === "edit") {
        setActiveSheet({ kind: "edit", itemId: item.id });
      } else if (action === "del") {
        const preview =
          item.title || item.text.slice(0, 60) || item.siteName || "this item";
        setActiveSheet({
          kind: "confirm",
          title: "Move to Trash?",
          message: `Move "${preview}" to Trash? You can restore it for 30 days.`,
          confirmLabel: "Move to Trash",
          danger: true,
          onConfirm: () => {
            void trashItem(item.id);
            showToast("Moved to trash", "Undo", () => {
              markAnimated(item.id);
              void restoreItem(item.id);
            });
          },
        });
      } else if (action === "restore") {
        void restoreItem(item.id);
        showToast("Restored");
      } else if (action === "purge") {
        setActiveSheet({
          kind: "confirm",
          title: "Delete forever?",
          message: "This item will be permanently deleted and cannot be undone.",
          confirmLabel: "Delete forever",
          danger: true,
          onConfirm: () => {
            void purgeItem(item.id);
            showToast("Deleted forever");
          },
        });
      }
    },
    [
      copyItem,
      markAnimated,
      purgeItem,
      restoreItem,
      setArchived,
      setPinned,
      setRead,
      showToast,
      trashItem,
    ],
  );

  const openDetail = useCallback(
    (item: StashItem) => {
      if (!item.read) void setRead(item.id, true);
      setActiveSheet({ kind: "detail", itemId: item.id });
    },
    [setRead],
  );

  const focusCapture = useCallback(() => {
    if (selectedIds) setSelectedIds(null);
    const el = captureRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    if (window.innerWidth >= 900) {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      el.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }, [selectedIds]);

  const focusCardByStep = useCallback((dir: 1 | -1) => {
    const cards = [...document.querySelectorAll<HTMLElement>("#out .card")];
    if (cards.length === 0) return;
    let idx = cards.findIndex((c) => c.dataset.id === focusedCardIdRef.current);
    if (idx < 0) idx = dir > 0 ? -1 : 0;
    idx = Math.max(0, Math.min(cards.length - 1, idx + dir));
    const card = cards[idx];
    focusedCardIdRef.current = card.dataset.id ?? null;
    card.focus({ preventScroll: true });
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    card.scrollIntoView({
      block: "nearest",
      behavior: reduced ? "auto" : "smooth",
    });
  }, []);

  const cycleTheme = useCallback(() => {
    const order = ["auto", "light", "dark"] as const;
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    void updateSettings({ theme: next });
    showToast(`Theme: ${next}`);
  }, [settings.theme, showToast, updateSettings]);

  useHotkeys({
    hasOpenSheet: activeSheet !== null,
    hasContextMenu: ctxMenu !== null,
    hasSelection: selectedIds !== null,
    hasQuery: query.length > 0,
    onOpenPalette: () => setActiveSheet({ kind: "palette" }),
    onCloseSheet: () => setActiveSheet(null),
    onCloseContextMenu: () => setCtxMenu(null),
    onClearSelection: () => setSelectedIds(null),
    onClearQuery: () => setQuery(""),
    onFocusSearch: () => searchRef.current?.focus(),
    onFocusCapture: focusCapture,
    onFocusNextCard: () => focusCardByStep(1),
    onFocusPrevCard: () => focusCardByStep(-1),
    onOpenHelp: () => setActiveSheet({ kind: "help" }),
  });

  const paletteCommands: PaletteCommand[] = useMemo(
    () => [
      ...FILTER_LIST.map(([f, label]) => ({
        label: `Go to ${label}`,
        run: () => {
          setFilter(f);
          setTag(null);
        },
      })),
      ...existingTags.map((t) => ({
        label: `Filter #${t}`,
        run: () => setTag(t),
      })),
      { label: "Settings", run: () => setActiveSheet({ kind: "settings" }) },
      {
        label: "Import bookmarks",
        run: () => setActiveSheet({ kind: "importExport", tab: "import" }),
      },
      {
        label: "Export library",
        run: () => setActiveSheet({ kind: "importExport", tab: "export" }),
      },
      { label: "Manage tags", run: () => setActiveSheet({ kind: "tagManager" }) },
      { label: "Switch theme", run: cycleTheme },
      {
        label: "Select items",
        run: () => setSelectedIds(new Set()),
      },
      {
        label: "Sort: newest",
        run: () => void updateSettings({ sort: "new" }),
      },
      {
        label: "Sort: oldest",
        run: () => void updateSettings({ sort: "old" }),
      },
      {
        label: "Sort: A to Z",
        run: () => void updateSettings({ sort: "az" }),
      },
      {
        label: "Open Vault",
        run: () => {
          setVaultOpen(true);
          setSelectedIds(null);
        },
      },
      { label: "Shortcuts", run: () => setActiveSheet({ kind: "help" }) },
      { label: "Focus capture", run: focusCapture },
    ],
    [cycleTheme, existingTags, focusCapture, updateSettings],
  );

  const handleBulkAction = (action: "pin" | "archive" | "trash" | "tag") => {
    const ids = [...(selectedIds ?? [])];
    if (ids.length === 0) {
      showToast("Select some items first");
      return;
    }
    if (action === "tag") {
      setBulkTagInput("");
      setActiveSheet({ kind: "bulkTag", ids });
      return;
    }
    if (action === "trash") {
      setActiveSheet({
        kind: "confirm",
        title: `Move ${ids.length} item${ids.length > 1 ? "s" : ""} to Trash?`,
        message: "You can restore trashed items for 30 days.",
        confirmLabel: "Move to Trash",
        danger: true,
        onConfirm: () => {
          void bulkUpdate(ids, "trash");
          setSelectedIds(null);
          showToast(`${ids.length} item${ids.length > 1 ? "s" : ""} moved to trash`);
        },
      });
      return;
    }
    void bulkUpdate(ids, action);
    setSelectedIds(null);
    showToast(`${ids.length} item${ids.length > 1 ? "s" : ""} updated`);
  };

  const handleBulkTagSubmit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (activeSheet?.kind !== "bulkTag") return;
    const clean = bulkTagInput.trim().toLowerCase().replace(/^#/, "");
    if (clean) {
      void bulkUpdate(activeSheet.ids, "addTag", clean);
    }
    setSelectedIds(null);
    setActiveSheet(null);
  };

  const handleToggleCheckbox = (item: StashItem, lineIndex: number) => {
    const lines = item.text.split("\n");
    lines[lineIndex] = lines[lineIndex].replace(/^- \[( |x)\]/, (_, c) =>
      c === " " ? "- [x]" : "- [ ]",
    );
    const nextText = lines.join("\n");
    void updateItem(item.id, { text: nextText });
  };

  if (!hasConvexUrl || (authLoading && backendTimedOut)) {
    return (
      <div className="splash-wrap" role="alert" aria-label="Backend unavailable">
        <div className="splash-card" style={{ maxWidth: "420px" }}>
          <div className="splash-top">
            <span className="logo">Stash</span>
            <span
              className="badge"
              style={{ background: "#ffa94d", color: "#161616" }}
            >
              ⚠ Backend unavailable
            </span>
          </div>
          <h2 style={{ margin: "6px 0 4px", fontSize: "20px" }}>
            {hasConvexUrl
              ? "Couldn’t reach your Convex backend"
              : "Convex URL is not configured"}
          </h2>
          <p className="mut" style={{ margin: "0 0 12px", lineHeight: 1.45 }}>
            {hasConvexUrl
              ? "The backend is taking too long to respond. Make sure your Convex deployment is running (npx convex dev) or check your internet connection."
              : "Set VITE_CONVEX_URL in .env.local (or run npx convex dev) to connect Stash to your backend."}
          </p>
          <div className="row" style={{ gap: "8px" }}>
            <button
              type="button"
              className="btn pri"
              style={{ flex: 1 }}
              onClick={() => window.location.reload()}
            >
              Retry connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="splash-wrap" role="status" aria-label="Loading Stash">
        <div className="splash-card">
          <div className="splash-top">
            <span className="logo">Stash</span>
            <span className="mut">save it, find it</span>
          </div>
          <div className="splash-pills" aria-hidden="true">
            <span className="splash-pill" style={{ background: "#74c0fc" }}>
              link
            </span>
            <span className="splash-pill" style={{ background: "#8ce99a" }}>
              note
            </span>
            <span className="splash-pill" style={{ background: "#ff7eb6" }}>
              image
            </span>
          </div>
          <div className="splash-bar" aria-hidden="true">
            <div className="splash-bar-fill" />
          </div>
          <div className="mut" style={{ textAlign: "center" }}>
            Connecting to your stash…
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const sheetItem =
    activeSheet && "itemId" in activeSheet
      ? items.find((i) => i.id === activeSheet.itemId) ?? null
      : null;

  const sheetVariant =
    activeSheet?.kind === "palette" ? "pal" : "modal";

  return (
    <>
      {!isOnline && (
        <div className="off">Offline: saves are queued and sync later</div>
      )}

      <InstallBanner
        visible={settings.onboardingSeen && !settings.installDismissed}
        onInstall={() => {
          if (deferredPromptRef.current) {
            void deferredPromptRef.current.prompt();
          } else {
            showToast("Use your browser menu, then Install app");
          }
        }}
        onDismiss={() => void updateSettings({ installDismissed: true })}
      />

      <Header
        isOnline={isOnline}
        queuedCount={queued.length}
        searchRef={searchRef}
        searchValue={query}
        onSearchChange={(next) => {
          if (next.trim().length > 0 && query.trim().length === 0) {
            setFilter("all");
            setTag(null);
            setSite(null);
          }
          setQuery(next);
        }}
        onToggleOffline={() => {
          toggleManualOffline();
          showToast(isOnline ? "Working offline — saves will queue ⏳" : "Back online");
        }}
        onOpenPalette={() => setActiveSheet({ kind: "palette" })}
        onCycleTheme={cycleTheme}
        onOpenSettings={() => setActiveSheet({ kind: "settings" })}
        vaultActive={vaultOpen}
        onOpenVault={() => {
          setVaultOpen(true);
          setSelectedIds(null);
          setActiveSheet(null);
        }}
      />

      <main className={settings.defaultView === "grid" ? "grid" : undefined}>
        <Sidebar
          items={items}
          activeFilter={filter}
          activeTag={tag}
          activeSite={site}
          isSelecting={selectedIds !== null}
          vaultActive={vaultOpen}
          vaultCount={vault.items.length}
          onOpenVault={() => {
            setVaultOpen(true);
            setSelectedIds(null);
            setActiveSheet(null);
          }}
          onNewItem={focusCapture}
          onToggleSelect={() =>
            setSelectedIds((cur) => (cur ? null : new Set()))
          }
          onSelectFilter={(f) => {
            setVaultOpen(false);
            setFilter(f);
            setTag(null);
            setSite(null);
          }}
          onSelectTag={(t) => {
            setVaultOpen(false);
            setSite(null);
            setTag((cur) => (cur === t ? null : t));
          }}
          onSelectSite={(s) => {
            setVaultOpen(false);
            setTag(null);
            setFilter("all");
            setSite((cur) => (cur === s ? null : s));
          }}
          onOpenTagManager={() => setActiveSheet({ kind: "tagManager" })}
          onOpenMobileFilters={() => setActiveSheet({ kind: "mobileFilters" })}
          onOpenHelp={() => setActiveSheet({ kind: "help" })}
          onOpenSettings={() => setActiveSheet({ kind: "settings" })}
        />

        <div className="content">
          {vaultOpen ? (
            <VaultView
              isConfigured={vault.isConfigured}
              isUnlocked={vault.isUnlocked}
              items={vault.items}
              tags={vault.tags}
              searchQuery={vaultQuery}
              isBusy={vault.isBusy}
              error={vault.error}
              sort={settings.sort}
              onCreate={handleVaultCreate}
              onUnlock={vault.unlock}
              onSetup={vault.setupVault}
              onLock={() => {
                vault.lock();
                setVaultQuery("");
              }}
              onUpdate={vault.updateVaultItem}
              onPin={vault.setPinned}
              onTrash={vault.trash}
              onRestore={vault.restore}
              onPurge={vault.purge}
              onClearError={vault.clearError}
              onToast={showToast}
              onSearchChange={setVaultQuery}
              onClearSearch={() => setVaultQuery("")}
              onClose={() => {
                vault.lock();
                setVaultOpen(false);
                setVaultQuery("");
              }}
            />
          ) : (
            <>
          {selectedIds ? (
            <BulkBar
              selectedCount={selectedIds.size}
              onPin={() => handleBulkAction("pin")}
              onArchive={() => handleBulkAction("archive")}
              onTag={() => handleBulkAction("tag")}
              onDelete={() => handleBulkAction("trash")}
              onDone={() => setSelectedIds(null)}
            />
          ) : (
            <CaptureBar
              inputRef={captureRef}
              imageStorageEnabled={canUploadImages}
              imagesOwnerOnly={imagesOwnerOnly}
              existingTags={existingTags}
              activeProjectTag={activeProjectTag}
              onChangeProjectTag={(t) => {
                setActiveProjectTag(t);
                if (t) showToast(`Auto-tagging all saves with #${t}`);
              }}
              onCaptureText={(t) => void captureText(t)}
              onCaptureImages={(files) => {
                if (files.length === 0) {
                  showToast(
                    imagesOwnerOnly
                      ? "Image uploads are owner-only on this hosted instance"
                      : "Image storage is off (see Settings)",
                  );
                  return;
                }
                files.forEach((f) => void captureImage(f));
              }}
            />
          )}

          {itemsLoading ? (
            <div className="list" style={{ marginTop: "16px" }}>
              <div className="card">
                <div className="skel" />
                <div className="skel" style={{ width: "60%" }} />
              </div>
              <div className="card">
                <div className="skel" />
                <div className="skel" style={{ width: "75%" }} />
              </div>
            </div>
          ) : (
            <Timeline
              allItems={items}
              visibleItems={visibleItems}
              filter={filter}
              tag={tag}
              site={site}
              query={query}
              sort={settings.sort}
              layoutMode={layoutMode}
              onChangeLayoutMode={setLayoutMode}
              onClearSite={() => setSite(null)}
              isSelecting={selectedIds !== null}
              selectedIds={selectedIds ?? new Set()}
              animatedIds={animatedIds}
              resurfaceEnabled={settings.resurfaceEnabled}
              resurfaceDismissed={resurfaceDismissed}
              onDismissResurface={() => {
                setResurfaceDismissed(true);
                try {
                  localStorage.setItem(
                    "stash-resurface-dismissed",
                    new Date().toDateString(),
                  );
                } catch {
                  // Ignore storage errors
                }
              }}
              onEmptyTrash={() => {
                const trashCount = items.filter((i) => i.trashedAt).length;
                setActiveSheet({
                  kind: "confirm",
                  title: "Empty trash?",
                  message: `Permanently delete ${trashCount} trashed item${trashCount === 1 ? "" : "s"}? This cannot be undone.`,
                  confirmLabel: "Empty trash",
                  danger: true,
                  onConfirm: () => {
                    void emptyTrash();
                    showToast("Trash emptied");
                  },
                });
              }}
              onToggleSelect={(id) =>
                setSelectedIds((cur) => {
                  const next = new Set(cur);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                })
              }
              onStartSelect={(id) => setSelectedIds(new Set([id]))}
              onToggleCheckbox={handleToggleCheckbox}
              onOpenDetail={openDetail}
              onOpenLightbox={(item) =>
                setActiveSheet({ kind: "lightbox", itemId: item.id })
              }
              onSelectTag={(t) => setTag((cur) => (cur === t ? null : t))}
              onAction={handleCardAction}
              onSetStatus={(target, nextStatus: ItemStatus | undefined) => {
                void setStatus(target.id, nextStatus);
              }}
              onQuickNote={(target, nextText) => {
                void updateItem(target.id, { text: nextText });
                showToast("Note saved ✓");
              }}
              onContextMenu={(ev: MouseEvent<HTMLElement>, item: StashItem) =>
                setCtxMenu({ item, x: ev.clientX, y: ev.clientY })
              }
              onFocusCard={(id) => {
                focusedCardIdRef.current = id;
              }}
            />
          )}
            </>
          )}
        </div>
      </main>

      <Sheet
        open={activeSheet !== null}
        variant={sheetVariant}
        onClose={() => {
          if (activeSheet?.kind === "onboarding") {
            void updateSettings({ onboardingSeen: true });
          }
          setActiveSheet(null);
        }}
      >
        {activeSheet?.kind === "detail" && sheetItem && (
          <DetailSheet
            item={sheetItem}
            onToggleCheckbox={handleToggleCheckbox}
            onAction={handleCardAction}
            onSetStatus={(target, nextStatus) => {
              void setStatus(target.id, nextStatus);
            }}
            onEdit={(item) =>
              setActiveSheet({ kind: "edit", itemId: item.id })
            }
            onSelectTag={(t) => setTag(t)}
            onClose={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "lightbox" && sheetItem && (
          <>
            {sheetItem.imageUrl && (
              <img
                src={sheetItem.imageUrl}
                alt={sheetItem.text || "Saved image"}
                style={{
                  width: "100%",
                  border: "3px solid var(--ink)",
                  borderRadius: "10px",
                }}
              />
            )}
            {sheetItem.text && <p>{sheetItem.text}</p>}
            <button
              type="button"
              className="btn pri"
              onClick={() => setActiveSheet(null)}
            >
              Close
            </button>
          </>
        )}

        {activeSheet?.kind === "edit" && sheetItem && (
          <EditSheet
            item={sheetItem}
            existingTags={existingTags}
            onSave={(patch) => {
              void updateItem(sheetItem.id, patch);
              setActiveSheet(null);
              showToast("Changes saved ✓");
            }}
            onCancel={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "settings" && (
          <SettingsSheet
            settings={settings}
            isOwner={isOwner}
            hasSampleItems={items.some((i) => i.isSeed)}
            onUpdate={(patch) => void updateSettings(patch)}
            onOpenPalette={() => setActiveSheet({ kind: "palette" })}
            onOpenImportExport={(tab) =>
              setActiveSheet({ kind: "importExport", tab })
            }
            onLoadSamples={() => {
              setActiveSheet(null);
              void handleLoadSamples();
            }}
            onUnloadSamples={() => {
              setActiveSheet(null);
              void handleUnloadSamples();
            }}
            onSignOut={() => {
              setActiveSheet(null);
              vault.lock();
              setVaultOpen(false);
              void signOut();
            }}
            onClose={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "importExport" && (
          <ImportExportSheet
            initialTab={activeSheet.tab}
            items={items}
            onImportBatch={bulkImport}
            onToast={showToast}
            onClose={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "mobileFilters" && (
          <div className="set-wrap">
            <div className="set-head">
              <h2>Filters, Sites & Tags</h2>
              <span className="mut">Jump to any view</span>
            </div>
            <div style={{ display: "grid", gap: "12px", maxHeight: "65vh", overflowY: "auto" }}>
              <div>
                <div className="set-sec-ttl" style={{ marginBottom: "6px" }}>Library</div>
                <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                  {FILTER_LIST.map(([f, label]) => (
                    <button
                      key={f}
                      type="button"
                      className={`chip${filter === f && !tag && !site ? " on" : ""}`}
                      onClick={() => {
                        setFilter(f);
                        setTag(null);
                        setSite(null);
                        setActiveSheet(null);
                      }}
                    >
                      <span>{label}</span>
                      <span className="n">{countForFilter(items, f)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="set-sec-ttl" style={{ marginBottom: "6px" }}>Smart Views</div>
                <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                  {SMART_FILTER_LIST.map(([f, label]) => (
                    <button
                      key={f}
                      type="button"
                      className={`chip${filter === f && !tag && !site ? " on" : ""}`}
                      onClick={() => {
                        setFilter(f);
                        setTag(null);
                        setSite(null);
                        setActiveSheet(null);
                      }}
                    >
                      <span>{label}</span>
                      <span className="n">{countForFilter(items, f)}</span>
                    </button>
                  ))}
                </div>
              </div>

              {collectSites(items).length > 0 && (
                <div>
                  <div className="set-sec-ttl" style={{ marginBottom: "6px" }}>Sites</div>
                  <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                    {collectSites(items).slice(0, 12).map(({ site: s, count }) => (
                      <button
                        key={s}
                        type="button"
                        className={`chip${site === s ? " on" : ""}`}
                        onClick={() => {
                          setTag(null);
                          setFilter("all");
                          setSite((cur) => (cur === s ? null : s));
                          setActiveSheet(null);
                        }}
                      >
                        <span>{s}</span>
                        <span className="n">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {existingTags.length > 0 && (
                <div>
                  <div className="row" style={{ marginBottom: "6px" }}>
                    <span className="set-sec-ttl">Tags</span>
                    <span className="sp" />
                    <button
                      type="button"
                      className="tag"
                      onClick={() => setActiveSheet({ kind: "tagManager" })}
                    >
                      Manage tags
                    </button>
                  </div>
                  <div className="row" style={{ flexWrap: "wrap", gap: "6px" }}>
                    {existingTags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`chip${tag === t ? " on" : ""}`}
                        onClick={() => {
                          setSite(null);
                          setTag((cur) => (cur === t ? null : t));
                          setActiveSheet(null);
                        }}
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="set-foot">
              <span className="sp" />
              <button type="button" className="btn pri" onClick={() => setActiveSheet(null)}>
                Done
              </button>
            </div>
          </div>
        )}

        {activeSheet?.kind === "tagManager" && (
          <TagManagerSheet
            items={items}
            collections={myCollections ?? []}
            onRenameTag={async (fromTag, toTag) => {
              const res = await renameTag(fromTag, toTag);
              if (tag === fromTag) setTag(toTag);
              showToast(`Updated ${res.updated} item${res.updated === 1 ? "" : "s"} ✓`);
            }}
            onDeleteTag={async (targetTag) => {
              const res = await deleteTag(targetTag);
              if (tag === targetTag) setTag(null);
              showToast(`Removed #${targetTag} from ${res.updated} item${res.updated === 1 ? "" : "s"}`);
            }}
            onPublishCollection={async (targetTag) => {
              const res = await publishCollectionMutation({ tag: targetTag });
              return res.slug;
            }}
            onUnpublishCollection={async (id) => {
              await unpublishCollectionMutation({ id });
              showToast("Collection unpublished");
            }}
            onCopyShareUrl={async (slug) => {
              const url = `${window.location.origin}/s/${slug}`;
              try {
                await navigator.clipboard.writeText(url);
                showToast("Public link copied ⧉");
              } catch {
                showToast(`Share URL: /s/${slug}`);
              }
            }}
            onClose={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "snooze" && sheetItem && (
          <div>
            <h2>Snooze / Remind me</h2>
            <p className="mut" style={{ margin: "0 0 12px" }}>
              Hides from All until the reminder time, then resurfaces at the top.
            </p>
            <div style={{ display: "grid", gap: "8px", marginBottom: "14px" }}>
              {getSnoozePresets().map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="btn"
                  style={{ textAlign: "left" }}
                  onClick={() => {
                    void setSnooze(sheetItem.id, preset.ts);
                    setActiveSheet(null);
                    showToast(`Snoozed until ${preset.label.split(" (")[0]} ⏰`);
                  }}
                >
                  ⏰ {preset.label}
                </button>
              ))}
              {sheetItem.snoozedUntil !== undefined && (
                <button
                  type="button"
                  className="btn pri"
                  onClick={() => {
                    void setSnooze(sheetItem.id, undefined);
                    setActiveSheet(null);
                    showToast("Unsnoozed ✓");
                  }}
                >
                  Wake up now (unsnooze)
                </button>
              )}
            </div>
            <div className="row">
              <span className="sp" />
              <button
                type="button"
                className="btn"
                onClick={() => setActiveSheet(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {activeSheet?.kind === "multiLinks" && (
          <div>
            <h2>Split {activeSheet.urls.length} pasted links?</h2>
            <p className="mut" style={{ margin: "0 0 12px" }}>
              We detected {activeSheet.urls.length} URLs. Save each as its own
              enriched link card, or keep them together as one note.
            </p>
            <div className="row" style={{ gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  const raw = activeSheet.raw;
                  setActiveSheet(null);
                  void captureText(raw, undefined, { forceNote: true });
                }}
              >
                Save as 1 note
              </button>
              <span className="sp" />
              <button
                type="button"
                className="btn pri"
                onClick={() => {
                  const { urls, inlineTags } = activeSheet;
                  setActiveSheet(null);
                  void captureLinks(urls, inlineTags);
                }}
              >
                Split into {activeSheet.urls.length} cards
              </button>
            </div>
          </div>
        )}

        {activeSheet?.kind === "palette" && (
          <CommandPalette
            commands={paletteCommands}
            onClose={() => setActiveSheet(null)}
          />
        )}

        {activeSheet?.kind === "help" && (
          <Help onClose={() => setActiveSheet(null)} />
        )}

        {activeSheet?.kind === "onboarding" && (
          <Onboarding
            onComplete={(loadSamples) => {
              void updateSettings({ onboardingSeen: true });
              setActiveSheet(null);
              if (loadSamples) {
                void handleLoadSamples();
              }
            }}
          />
        )}

        {activeSheet?.kind === "bulkTag" && (
          <form onSubmit={handleBulkTagSubmit}>
            <h2>Add a tag to {activeSheet.ids.length} items</h2>
            <input
              className="fld"
              placeholder="Tag name"
              autoFocus
              value={bulkTagInput}
              onChange={(ev) => setBulkTagInput(ev.target.value)}
            />
            <button type="submit" className="btn pri">
              Add tag
            </button>
          </form>
        )}

        {activeSheet?.kind === "confirm" && (
          <div>
            <h2>{activeSheet.title}</h2>
            <p className="mut" style={{ margin: "0 0 16px" }}>
              {activeSheet.message}
            </p>
            <div className="row">
              <button
                type="button"
                className="btn"
                onClick={() => setActiveSheet(null)}
              >
                Cancel
              </button>
              <span className="sp" />
              <button
                type="button"
                className="btn pri"
                style={
                  activeSheet.danger ? { background: "#ff6b6b" } : undefined
                }
                onClick={() => {
                  const fn = activeSheet.onConfirm;
                  setActiveSheet(null);
                  fn();
                }}
              >
                {activeSheet.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <ContextMenu
        item={ctxMenu?.item ?? null}
        x={ctxMenu?.x ?? 0}
        y={ctxMenu?.y ?? 0}
        onAction={handleCardAction}
        onClose={() => setCtxMenu(null)}
      />

      <DropOverlay active={isDragging} />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
