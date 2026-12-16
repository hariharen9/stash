import type { StashItem } from "./types";
import { getHostname, isUrl, normalizeUrl } from "./url";

export interface ImportCandidate {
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
}

export interface ParsedImport {
  formatLabel: string;
  items: ImportCandidate[];
}

export type ExportFormat = "json" | "html" | "csv" | "markdown";
export type ExportScope = "active" | "all" | "withTrash";

function cleanTag(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
}

function parseTagList(raw: string | undefined): string[] {
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(/[,|;]+/)
        .map(cleanTag)
        .filter(Boolean),
    ),
  ];
}

function parseTimestamp(raw: string | number | undefined): number | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  const str = String(raw).trim();
  if (/^\d+$/.test(str)) {
    const num = Number(str);
    return num < 1e12 ? num * 1000 : num;
  }
  const ms = Date.parse(str);
  return Number.isFinite(ms) ? ms : undefined;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function parseBookmarksHtml(html: string): ParsedImport {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const isPocket =
    /ril_export|pocket/i.test(html.slice(0, 1200)) ||
    Boolean(doc.querySelector("a[time_added]"));
  const formatLabel = isPocket
    ? "Pocket HTML Export"
    : "Browser Bookmarks (HTML)";

  const items: ImportCandidate[] = [];
  const ignoredFolders = new Set([
    "bookmarks bar",
    "bookmarks toolbar",
    "bookmarks menu",
    "other bookmarks",
    "mobile bookmarks",
    "favorites",
    "favorites bar",
    "unread",
  ]);

  function walkDl(dl: Element, folderStack: string[]) {
    const children = [...dl.children];
    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      if (el.tagName !== "DT") continue;

      const h3 = el.querySelector(":scope > h3");
      const subDl =
        el.querySelector(":scope > dl") ??
        (children[i + 1]?.tagName === "DL" ? children[i + 1] : null);

      if (h3 && subDl) {
        const folderName = h3.textContent?.trim() ?? "";
        walkDl(subDl, folderName ? [...folderStack, folderName] : folderStack);
        continue;
      }

      const anchor = el.querySelector(":scope > a");
      if (!anchor) continue;
      const href = anchor.getAttribute("href")?.trim();
      if (!href || !/^https?:\/\//i.test(href)) continue;

      const url = normalizeUrl(href);
      const title = anchor.textContent?.trim() || undefined;
      const attrTags = parseTagList(anchor.getAttribute("tags") ?? undefined);
      const folderTags = folderStack
        .filter((f) => !ignoredFolders.has(f.toLowerCase()))
        .map(cleanTag)
        .filter(Boolean);
      const archived = folderStack.some((f) =>
        /^(read archive|archive|archived)$/i.test(f),
      );

      // Netscape format sometimes puts a <DD> description right after <DT>
      const dd =
        el.querySelector(":scope > dd") ??
        (children[i + 1]?.tagName === "DD" ? children[i + 1] : null);
      const description = dd?.textContent?.trim() || undefined;

      const createdAt = parseTimestamp(
        anchor.getAttribute("add_date") ??
          anchor.getAttribute("time_added") ??
          undefined,
      );

      items.push({
        type: "link",
        text: "",
        url,
        title,
        description,
        siteName: getHostname(url),
        tags: [...new Set([...folderTags, ...attrTags])],
        archived,
        read: archived,
        createdAt,
      });
    }
  }

  const rootDls = [...doc.querySelectorAll("body > dl, dl")];
  if (rootDls.length > 0) {
    walkDl(rootDls[0], []);
  } else {
    // Fallback: grab any <a href="http...">
    for (const a of doc.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href")?.trim();
      if (!href || !/^https?:\/\//i.test(href)) continue;
      const url = normalizeUrl(href);
      items.push({
        type: "link",
        text: "",
        url,
        title: a.textContent?.trim() || undefined,
        siteName: getHostname(url),
        tags: parseTagList(a.getAttribute("tags") ?? undefined),
        createdAt: parseTimestamp(a.getAttribute("add_date") ?? undefined),
      });
    }
  }

  return { formatLabel, items };
}

function parseCsvImport(csvText: string): ParsedImport {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return { formatLabel: "CSV", items: [] };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) =>
    headers.findIndex((h) => names.includes(h));

  const isRaindrop =
    headers.includes("excerpt") && headers.includes("folder");
  const isPocket =
    headers.includes("time_added") && headers.includes("status");
  const formatLabel = isRaindrop
    ? "Raindrop.io CSV"
    : isPocket
      ? "Pocket CSV"
      : "CSV Import";

  const idxUrl = col("url", "href", "link", "uri");
  const idxTitle = col("title", "name");
  const idxText = col("text", "note", "notes", "selection", "body");
  const idxDesc = col("description", "excerpt", "summary");
  const idxTags = col("tags", "tag");
  const idxFolder = col("folder", "folders", "category", "collection");
  const idxCreated = col("created", "createdat", "time_added", "date", "added");
  const idxStatus = col("status", "state");
  const idxArchived = col("archived", "archive");
  const idxPinned = col("pinned", "favorite", "starred");
  const idxRead = col("read");

  const items: ImportCandidate[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const get = (idx: number) => (idx >= 0 ? row[idx]?.trim() ?? "" : "");

    const rawUrl = get(idxUrl);
    const title = get(idxTitle) || undefined;
    const text = get(idxText);
    const description = get(idxDesc) || undefined;
    const folderTags = get(idxFolder)
      .split(/[/>]+/)
      .map(cleanTag)
      .filter((t) => t && t !== "unsorted");
    const tags = [...new Set([...parseTagList(get(idxTags)), ...folderTags])];

    const status = get(idxStatus).toLowerCase();
    const archived =
      status === "archive" ||
      status === "archived" ||
      /^(true|1|yes)$/i.test(get(idxArchived));
    const pinned = /^(true|1|yes)$/i.test(get(idxPinned));
    const read =
      idxRead >= 0 ? /^(true|1|yes)$/i.test(get(idxRead)) : archived;
    const createdAt = parseTimestamp(get(idxCreated));

    if (rawUrl && isUrl(rawUrl)) {
      const url = normalizeUrl(rawUrl);
      items.push({
        type: "link",
        text,
        url,
        title,
        description,
        siteName: getHostname(url),
        tags,
        pinned,
        archived,
        read,
        createdAt,
      });
    } else if (text || title || description) {
      items.push({
        type: "text",
        text: [title, text, description].filter(Boolean).join("\n"),
        tags,
        pinned,
        archived,
        read,
        createdAt,
      });
    }
  }

  return { formatLabel, items };
}

function parseStashJson(rawJson: string): ParsedImport {
  const parsed = JSON.parse(rawJson) as unknown;
  const arr = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        "items" in parsed &&
        Array.isArray((parsed as { items: unknown[] }).items)
      ? (parsed as { items: unknown[] }).items
      : [];

  const items: ImportCandidate[] = [];
  for (const entry of arr) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const rawUrl = typeof obj.url === "string" ? obj.url.trim() : "";
    const text = typeof obj.text === "string" ? obj.text : "";
    const title = typeof obj.title === "string" ? obj.title : undefined;
    const description =
      typeof obj.description === "string" ? obj.description : undefined;
    const tags = Array.isArray(obj.tags)
      ? obj.tags.map((t) => cleanTag(String(t))).filter(Boolean)
      : [];

    if (rawUrl && isUrl(rawUrl)) {
      const url = normalizeUrl(rawUrl);
      items.push({
        type: "link",
        text,
        url,
        title,
        description,
        siteName:
          typeof obj.siteName === "string" ? obj.siteName : getHostname(url),
        tags,
        pinned: Boolean(obj.pinned),
        archived: Boolean(obj.archived),
        read: obj.read === undefined ? true : Boolean(obj.read),
        createdAt: parseTimestamp(
          typeof obj.createdAt === "number" ? obj.createdAt : undefined,
        ),
      });
    } else if (text.trim()) {
      items.push({
        type: "text",
        text: text.trim(),
        title,
        tags,
        pinned: Boolean(obj.pinned),
        archived: Boolean(obj.archived),
        read: obj.read === undefined ? true : Boolean(obj.read),
        createdAt: parseTimestamp(
          typeof obj.createdAt === "number" ? obj.createdAt : undefined,
        ),
      });
    }
  }

  return { formatLabel: "Stash JSON", items };
}

function parseMarkdownOrText(raw: string): ParsedImport {
  const items: ImportCandidate[] = [];
  const seenUrls = new Set<string>();

  // Extract markdown links [Title](https://...)
  const mdRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = mdRegex.exec(raw)) !== null) {
    const url = normalizeUrl(match[2]);
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    items.push({
      type: "link",
      text: "",
      url,
      title: match[1].trim(),
      siteName: getHostname(url),
      tags: [],
    });
  }

  // Extract bare URLs on remaining lines
  const urlRegex = /https?:\/\/[^\s<>)"']+/gi;
  while ((match = urlRegex.exec(raw)) !== null) {
    const url = normalizeUrl(match[0]);
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    items.push({
      type: "link",
      text: "",
      url,
      siteName: getHostname(url),
      tags: [],
    });
  }

  return { formatLabel: "Markdown / Text Links", items };
}

/** Auto-detect format and parse Browser HTML, Pocket/Raindrop CSV, Stash JSON, or Markdown links. */
export function parseImportContent(
  content: string,
  fileName = "",
): ParsedImport {
  const trimmed = content.trim();
  if (!trimmed) return { formatLabel: "Empty", items: [] };

  const lowerName = fileName.toLowerCase();
  if (
    lowerName.endsWith(".json") ||
    trimmed.startsWith("[") ||
    trimmed.startsWith("{")
  ) {
    try {
      return parseStashJson(trimmed);
    } catch {
      // Fall through if not valid JSON
    }
  }

  if (
    lowerName.endsWith(".html") ||
    lowerName.endsWith(".htm") ||
    /<(dl|dt|a\s+href|!doctype\s+netscape)/i.test(trimmed.slice(0, 2000))
  ) {
    return parseBookmarksHtml(trimmed);
  }

  if (
    lowerName.endsWith(".csv") ||
    (/^[^,\n]+,[^,\n]+/m.test(trimmed) &&
      /(url|href|link|time_added|excerpt)/i.test(trimmed.split("\n")[0] ?? ""))
  ) {
    return parseCsvImport(trimmed);
  }

  return parseMarkdownOrText(trimmed);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeCsvCell(s: string): string {
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Export Stash items into JSON, Netscape Bookmarks HTML, CSV, or Markdown. */
export function buildExportFile(
  allItems: StashItem[],
  format: ExportFormat,
  scope: ExportScope,
): { content: string; mimeType: string; filename: string } {
  const filtered = allItems.filter((item) => {
    if (scope === "active") return !item.trashedAt && !item.archived;
    if (scope === "all") return !item.trashedAt;
    return true;
  });

  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    const clean = filtered.map((item) => {
      const copy = { ...item };
      delete copy.imageUrl;
      return copy;
    });
    return {
      content: JSON.stringify(
        {
          app: "Stash",
          version: 1,
          exportedAt: new Date().toISOString(),
          count: clean.length,
          items: clean,
        },
        null,
        2,
      ),
      mimeType: "application/json",
      filename: `stash-export-${dateStamp}.json`,
    };
  }

  if (format === "html") {
    const links = filtered.filter((i) => i.type === "link" && i.url);
    const lines = [
      "<!DOCTYPE NETSCAPE-Bookmark-file-1>",
      '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
      "<TITLE>Stash Bookmarks</TITLE>",
      "<H1>Stash Bookmarks</H1>",
      "<DL><p>",
      ...links.map((item) => {
        const addDate = Math.floor(item.createdAt / 1000);
        const tags = item.tags.join(",");
        const title = escapeHtml(item.title || item.siteName || item.url || "Link");
        const desc = item.description
          ? `\n    <DD>${escapeHtml(item.description)}`
          : "";
        return `  <DT><A HREF="${escapeHtml(item.url!)}" ADD_DATE="${addDate}" TAGS="${escapeHtml(tags)}">${title}</A>${desc}`;
      }),
      "</DL><p>",
    ];
    return {
      content: lines.join("\n"),
      mimeType: "text/html",
      filename: `stash-bookmarks-${dateStamp}.html`,
    };
  }

  if (format === "csv") {
    const header = [
      "type",
      "title",
      "url",
      "text",
      "tags",
      "pinned",
      "archived",
      "read",
      "createdAt",
    ];
    const rows = [
      header.join(","),
      ...filtered.map((i) =>
        [
          i.type,
          i.title ?? "",
          i.url ?? "",
          i.text ?? "",
          i.tags.join(", "),
          String(i.pinned),
          String(i.archived),
          String(i.read),
          new Date(i.createdAt).toISOString(),
        ]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];
    return {
      content: rows.join("\n"),
      mimeType: "text/csv",
      filename: `stash-export-${dateStamp}.csv`,
    };
  }

  // Markdown
  const lines: string[] = [
    `# Stash Export (${dateStamp})`,
    "",
    `> ${filtered.length} saved item${filtered.length === 1 ? "" : "s"}`,
    "",
  ];
  for (const item of filtered) {
    const tagStr = item.tags.map((t) => `#${t}`).join(" ");
    if (item.type === "link" && item.url) {
      const title = item.title || item.siteName || item.url;
      lines.push(`- [${title}](${item.url})${tagStr ? ` ${tagStr}` : ""}`);
      if (item.description) lines.push(`  - ${item.description}`);
      if (item.text) lines.push(`  - ${item.text.replace(/\n/g, " ")}`);
    } else {
      lines.push(`- **${item.type === "image" ? "Image" : "Note"}**${tagStr ? ` ${tagStr}` : ""}`);
      if (item.text) {
        for (const l of item.text.split("\n")) {
          lines.push(`  ${l}`);
        }
      }
    }
  }

  return {
    content: lines.join("\n"),
    mimeType: "text/markdown",
    filename: `stash-export-${dateStamp}.md`,
  };
}
