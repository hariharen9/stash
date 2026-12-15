import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function getHtmlAttr(tag: string, attrName: string): string | undefined {
  const re = new RegExp(
    `(?:^|\\s)${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>\\x60]+))`,
    "i",
  );
  const m = tag.match(re);
  if (!m) return undefined;
  const raw = m[1] ?? m[2] ?? m[3];
  return raw ? decodeHtmlEntities(raw.replace(/\/$/, "")) : undefined;
}

function extractMeta(html: string, attrName: string, attrValue: string): string | undefined {
  const target = attrValue.toLowerCase();
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const val = getHtmlAttr(tag, attrName);
    if (val && val.toLowerCase() === target) {
      const content = getHtmlAttr(tag, "content");
      if (content) return content;
    }
  }
  return undefined;
}

function extractTitleTag(html: string): string | undefined {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!m?.[1]) return undefined;
  const cleaned = decodeHtmlEntities(m[1].replace(/\s+/g, " "));
  return cleaned || undefined;
}

function extractIconHref(html: string): string | undefined {
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of links) {
    const rel = getHtmlAttr(tag, "rel")?.toLowerCase() ?? "";
    if (rel.includes("icon")) {
      const href = getHtmlAttr(tag, "href");
      if (href) return href.trim();
    }
  }
  return undefined;
}

function resolveMaybeUrl(raw: string | undefined, baseUrl: string): string | undefined {
  if (!raw) return undefined;
  try {
    return new URL(raw, baseUrl).toString();
  } catch {
    return undefined;
  }
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Fetch Open Graph, Twitter, and <title> metadata for a saved link with a 5 s timeout. */
export const fetchLinkMetadata = internalAction({
  args: {
    itemId: v.id("items"),
    url: v.string(),
  },
  handler: async (ctx, args) => {
    const fallbackSite = hostnameOf(args.url);
    let title = fallbackSite;
    let description: string | undefined;
    let siteName = fallbackSite;
    let thumbnailUrl: string | undefined;
    let faviconUrl: string | undefined;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch(args.url, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; Stash/1.0; +https://github.com/stash)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
        redirect: "follow",
      });

      if (res.ok) {
        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("text/html") || contentType.includes("xhtml")) {
          // Read only the head/first 256 KB to avoid buffering huge pages
          const text = (await res.text()).slice(0, 262_144);
          const ogTitle = extractMeta(text, "property", "og:title");
          const twTitle = extractMeta(text, "name", "twitter:title");
          const docTitle = extractTitleTag(text);
          title = ogTitle || twTitle || docTitle || fallbackSite;

          description =
            extractMeta(text, "property", "og:description") ||
            extractMeta(text, "name", "twitter:description") ||
            extractMeta(text, "name", "description");

          siteName =
            extractMeta(text, "property", "og:site_name") || fallbackSite;

          const rawImg =
            extractMeta(text, "property", "og:image") ||
            extractMeta(text, "property", "og:image:url") ||
            extractMeta(text, "name", "twitter:image") ||
            extractMeta(text, "name", "twitter:image:src");
          thumbnailUrl = resolveMaybeUrl(rawImg, res.url || args.url);

          const rawIcon = extractIconHref(text);
          faviconUrl =
            resolveMaybeUrl(rawIcon, res.url || args.url) ??
            resolveMaybeUrl("/favicon.ico", res.url || args.url);
        }
      }
    } catch {
      // Timeout or network error — fall back to hostname
    } finally {
      clearTimeout(timer);
    }

    await ctx.runMutation(internal.items.applyMetadata, {
      itemId: args.itemId,
      title,
      description,
      siteName,
      thumbnailUrl,
      faviconUrl,
    });
  },
});
