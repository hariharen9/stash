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
 * Extract multiple URLs when the input contains 2+ URLs (even mixed with prose,
 * such as a WhatsApp message with several links) plus optional inline #tags.
 */
export function extractMultipleUrls(input: string): {
  urls: string[];
  inlineTags: string[];
} | null {
  const { cleanText, tags: inlineTags } = extractInlineTags(input || "");
  if (!cleanText) return null;

  const found: string[] = [];
  const tokens = cleanText.split(/\s+/).filter(Boolean);
  for (const rawTok of tokens) {
    // Strip trailing punctuation like commas or closing parens around URLs
    const tok = rawTok.replace(/^[(<["']+|[)>\]"',.;!?]+$/g, "");
    if (isUrl(tok)) {
      found.push(normalizeUrl(tok));
    }
  }

  const urls = [...new Set(found)];
  return urls.length >= 2 ? { urls, inlineTags } : null;
}

/**
 * Extract a single URL from mixed share-sheet text (e.g. "2BHK Flat https://99acres.com/...")
 * and return the remaining prose as an optional note.
 */
export function extractSingleUrlFromMixedText(input: string): {
  url: string;
  noteText: string;
} | null {
  const m = input.match(/https?:\/\/[^\s<>)"']+/i);
  if (!m) return null;
  const rawUrl = m[0].replace(/[),.;!?]+$/, "");
  if (!isUrl(rawUrl)) return null;
  const url = normalizeUrl(rawUrl);
  const noteText = input
    .replace(m[0], "")
    .replace(/\s+/g, " ")
    .trim();
  return { url, noteText };
}
