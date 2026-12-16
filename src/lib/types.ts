export type ItemType = "text" | "link" | "image";

export type FilterType =
  | "all"
  | "unread"
  | "link"
  | "text"
  | "image"
  | "pinned"
  | "snoozed"
  | "untagged"
  | "videos"
  | "pdfs"
  | "archived"
  | "trash";

export type ItemStatus =
  | "shortlisted"
  | "contacted"
  | "visited"
  | "ruled_out";

export const ITEM_STATUS_LIST: ReadonlyArray<{
  value: ItemStatus;
  label: string;
  color: string;
}> = [
  { value: "shortlisted", label: "★ Shortlisted", color: "#ffd93d" },
  { value: "contacted", label: "📞 Contacted", color: "#74c0fc" },
  { value: "visited", label: "✓ Visited", color: "#8ce99a" },
  { value: "ruled_out", label: "✕ Ruled out", color: "#ffc9c9" },
];

export interface DomainTagRule {
  domain: string;
  tag: string;
}

export interface KeywordTagRule {
  keyword: string;
  tag: string;
}

export interface PublicCollection {
  _id: string;
  slug: string;
  tag: string;
  title: string;
  createdAt: number;
}

export type SortType = "new" | "old" | "az";
export type ThemeType = "auto" | "light" | "dark";

export interface StashItem {
  id: string;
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
  createdAt: number;
  updatedAt: number;
  /** True while link metadata action is still running */
  loading?: boolean;
  /** True while item is queued offline in IndexedDB */
  pending?: boolean;
  /** True for opt-in sample/demo items */
  isSeed?: boolean;
}

export interface StashSettings {
  imageStorageEnabled: boolean;
  theme: ThemeType;
  defaultView: "list" | "grid";
  sort: SortType;
  accent: number;
  onboardingSeen: boolean;
  installDismissed: boolean;
  autoTagEnabled: boolean;
  domainTagRules: DomainTagRule[];
  keywordTagRules: KeywordTagRule[];
}

export const ACCENT_PALETTE = [
  "#ffd93d",
  "#ff7eb6",
  "#74c0fc",
  "#8ce99a",
  "#ffa94d",
] as const;

export const DEFAULT_SETTINGS: StashSettings = {
  imageStorageEnabled: true,
  theme: "light",
  defaultView: "list",
  sort: "new",
  accent: 0,
  onboardingSeen: false,
  installDismissed: false,
  autoTagEnabled: true,
  domainTagRules: [],
  keywordTagRules: [],
};

export const FILTER_LIST: ReadonlyArray<[FilterType, string]> = [
  ["all", "All"],
  ["unread", "Unread"],
  ["link", "Links"],
  ["text", "Notes"],
  ["image", "Images"],
  ["pinned", "★ Pinned"],
  ["snoozed", "Snoozed"],
  ["archived", "Archived"],
  ["trash", "Trash"],
];

export const SMART_FILTER_LIST: ReadonlyArray<[FilterType, string]> = [
  ["untagged", "Untagged"],
  ["videos", "Videos to Watch"],
  ["pdfs", "PDFs"],
];
