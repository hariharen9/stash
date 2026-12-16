const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;

/** Check whether a trimmed input string looks like a web URL without whitespace. */
export function isUrl(input: string): boolean {
  const s = input.trim();
  return s.length > 0 && !/\s/.test(s) && URL_REGEX.test(s);
}

/** Ensure a URL string has an http:// or https:// scheme. */
export function normalizeUrl(input: string): string {
  const s = input.trim();
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

/** Extract a clean hostname (without leading www.) from a URL. */
export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Derive a human-readable fallback title from a URL's last path segment or hostname. */
export function fallbackTitleFromUrl(url: string): string {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).pop();
    if (!last) return getHostname(url);
    return decodeURIComponent(last)
      .replace(/[-_]+/g, " ")
      .replace(/^./, (c) => c.toUpperCase());
  } catch {
    return url;
  }
}

const THUMB_COLORS = ["#ffd93d", "#ff7eb6", "#74c0fc", "#8ce99a", "#ffa94d"];

/** Pick a deterministic accent color from a hostname or string. */
export function colorForString(s: string): string {
  const sum = [...String(s)].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return THUMB_COLORS[sum % THUMB_COLORS.length];
}

/**
 * Extract standalone #tags (preceded by start or whitespace) from captured text
 * without touching URL fragments like https://example.com#section.
 */
export function extractInlineTags(input: string): {
  cleanText: string;
  tags: string[];
} {
  const found = new Set<string>();
  const cleaned = input
    .replace(/(^|\s)#([a-z0-9_-]{1,32})(?=\s|$)/gi, (_match, prefix, tag) => {
      found.add(String(tag).toLowerCase());
      return prefix;
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  return { cleanText: cleaned, tags: [...found] };
}

/**
 * Extract multiple URLs when the input consists purely of 2+ URLs (separated by
 * whitespace/newlines) plus optional inline #tags. Returns null otherwise.
 */
export function extractMultipleUrls(input: string): {
  urls: string[];
  inlineTags: string[];
} | null {
  const { cleanText, tags: inlineTags } = extractInlineTags(input || "");
  if (!cleanText) return null;
  const tokens = cleanText.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return null;
  if (!tokens.every((tok) => isUrl(tok))) return null;
  const urls = [...new Set(tokens.map((tok) => normalizeUrl(tok)))];
  return urls.length >= 2 ? { urls, inlineTags } : null;
}
