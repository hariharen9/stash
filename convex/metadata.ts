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

const BLOCKED_TITLE_RE =
  /^(just a moment|access denied|attention required|403 forbidden|404 not found|robot or human|captcha|verify you are human)/i;

const UPPER_WORDS = new Set(["bhk", "rk", "ac", "pg", "it", "api", "ui", "ux", "ai", "ml", "js", "ts", "css", "html", "sql", "pdf"]);
const LOWER_WORDS = new Set(["for", "in", "on", "at", "to", "of", "and", "or", "with", "near", "by", "from"]);

function formatSlugPhrase(raw: string): string {
  const cleaned = decodeURIComponent(raw)
    .replace(/[-_]+/g, " ")
    .replace(/\b(spid|npspid|id)\s*[a-z0-9]+$/i, "")
    .replace(/\bbedroom apartment flat\b/gi, "Apartment")
    .replace(/\b(\d+)\s*sqft\b/gi, (_, n) => `${Number(n).toLocaleString("en-IN")} sq.ft.`)
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";

  return cleaned
    .split(" ")
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (UPPER_WORDS.has(lower)) return lower.toUpperCase();
      if (idx > 0 && LOWER_WORDS.has(lower)) return lower;
      if (/^\d+$/.test(word) || lower === "sq.ft.") return word;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

function slugFallbackTitle(rawUrl: string): string | undefined {
  try {
    const u = new URL(rawUrl);
    const parts = u.pathname
      .split("/")
      .filter(Boolean)
      .filter((p) => !/^(property|propertydetail|pdp|spid|details|rent|buy|sale)$/i.test(p));
    // Pick the longest descriptive slug segment
    const best = parts.sort((a, b) => b.length - a.length)[0];
    if (!best || best.length < 6) return undefined;
    const formatted = formatSlugPhrase(best);
    return formatted.length >= 4 ? formatted : undefined;
  } catch {
    return undefined;
  }
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^(www\.|m\.|music\.)/, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id && /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed")
      ) {
        return /^[\w-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface MetadataResult {
  title: string;
  description?: string;
  siteName: string;
  thumbnailUrl?: string;
  faviconUrl?: string;
}

async function fetchSpecializedMetadata(
  rawUrl: string,
  signal: AbortSignal,
): Promise<MetadataResult | null> {
  const ytId = extractYouTubeId(rawUrl);
  if (ytId) {
    const out: MetadataResult = {
      title: "YouTube Video",
      siteName: "YouTube",
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      faviconUrl: "https://www.youtube.com/favicon.ico",
    };
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${ytId}`)}&format=json`,
      { signal },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      if (data.title) out.title = data.title;
      if (data.author_name) out.description = `Channel: ${data.author_name}`;
      if (data.thumbnail_url) out.thumbnailUrl = data.thumbnail_url;
    }
    return out;
  }

  let u: URL;
  try {
    u = new URL(rawUrl);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);

  // GitHub repo (github.com/owner/repo)
  if (host === "github.com" && parts.length === 2) {
    const [owner, repo] = parts;
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
      signal,
      headers: {
        "User-Agent": "StashApp/1.0",
        Accept: "application/vnd.github+json",
      },
    });
    if (res.ok) {
      const d = (await res.json()) as {
        full_name?: string;
        description?: string;
        stargazers_count?: number;
        language?: string;
        license?: { spdx_id?: string };
      };
      const stats = [
        typeof d.stargazers_count === "number"
          ? `★ ${formatCompactCount(d.stargazers_count)}`
          : null,
        d.language ?? null,
        d.license?.spdx_id && d.license.spdx_id !== "NOASSERTION"
          ? d.license.spdx_id
          : null,
      ]
        .filter(Boolean)
        .join(" · ");
      const desc = [stats, d.description].filter(Boolean).join(" — ");
      return {
        title: d.full_name || `${owner}/${repo}`,
        description: desc || undefined,
        siteName: "github.com",
        thumbnailUrl: `https://opengraph.githubassets.com/1/${owner}/${repo}`,
        faviconUrl: "https://github.com/favicon.ico",
      };
    }
  }

  // X / Twitter post via fxtwitter public API
  if (
    (host === "x.com" || host === "twitter.com") &&
    parts.length >= 3 &&
    parts[1] === "status" &&
    /^\d+$/.test(parts[2])
  ) {
    const res = await fetch(
      `https://api.fxtwitter.com/${parts[0]}/status/${parts[2]}`,
      { signal, headers: { "User-Agent": "StashApp/1.0" } },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        tweet?: {
          text?: string;
          author?: { name?: string; screen_name?: string };
          media?: { photos?: Array<{ url?: string }> };
        };
      };
      if (d.tweet) {
        const author = d.tweet.author?.name
          ? `${d.tweet.author.name} (@${d.tweet.author.screen_name ?? parts[0]})`
          : `@${parts[0]}`;
        return {
          title: author,
          description: d.tweet.text || undefined,
          siteName: "x.com",
          thumbnailUrl: d.tweet.media?.photos?.[0]?.url,
          faviconUrl: "https://x.com/favicon.ico",
        };
      }
    }
  }

  // npm package
  if (host === "npmjs.com" && parts[0] === "package" && parts[1]) {
    const pkg =
      parts[1].startsWith("@") && parts[2]
        ? `${parts[1]}/${parts[2]}`
        : parts[1];
    const res = await fetch(
      `https://registry.npmjs.org/${encodeURIComponent(pkg)}/latest`,
      { signal },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        name?: string;
        version?: string;
        description?: string;
        license?: string;
      };
      const meta = [
        d.version ? `v${d.version}` : null,
        typeof d.license === "string" ? d.license : null,
      ]
        .filter(Boolean)
        .join(" · ");
      return {
        title: d.name || pkg,
        description: [meta, d.description].filter(Boolean).join(" — ") || undefined,
        siteName: "npmjs.com",
        faviconUrl: "https://static-production.npmjs.com/b0f1a8318363185cc2ea6a40ac23eeb2.png",
      };
    }
  }

  // PyPI package
  if (host === "pypi.org" && parts[0] === "project" && parts[1]) {
    const pkg = parts[1];
    const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(pkg)}/json`, {
      signal,
    });
    if (res.ok) {
      const d = (await res.json()) as {
        info?: {
          name?: string;
          version?: string;
          summary?: string;
          license?: string;
        };
      };
      const info = d.info;
      if (info) {
        const meta = [
          info.version ? `v${info.version}` : null,
          info.license ? info.license.slice(0, 24) : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return {
          title: info.name || pkg,
          description: [meta, info.summary].filter(Boolean).join(" — ") || undefined,
          siteName: "pypi.org",
          faviconUrl: "https://pypi.org/static/images/favicon.35549fe8.ico",
        };
      }
    }
  }

  // Hacker News item
  if (host === "news.ycombinator.com" && parts[0] === "item") {
    const id = u.searchParams.get("id");
    if (id && /^\d+$/.test(id)) {
      const res = await fetch(
        `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
        { signal },
      );
      if (res.ok) {
        const d = (await res.json()) as {
          title?: string;
          score?: number;
          descendants?: number;
          by?: string;
        } | null;
        if (d?.title) {
          const stats = [
            typeof d.score === "number" ? `▲ ${d.score}` : null,
            typeof d.descendants === "number" ? `${d.descendants} comments` : null,
            d.by ? `by ${d.by}` : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return {
            title: d.title,
            description: stats || undefined,
            siteName: "news.ycombinator.com",
            faviconUrl: "https://news.ycombinator.com/favicon.ico",
          };
        }
      }
    }
  }

  // Stack Overflow question
  if (
    host === "stackoverflow.com" &&
    parts[0] === "questions" &&
    parts[1] &&
    /^\d+$/.test(parts[1])
  ) {
    const res = await fetch(
      `https://api.stackexchange.com/2.3/questions/${parts[1]}?site=stackoverflow`,
      { signal },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        items?: Array<{
          title?: string;
          score?: number;
          answer_count?: number;
          is_answered?: boolean;
          tags?: string[];
        }>;
      };
      const q = d.items?.[0];
      if (q?.title) {
        const stats = [
          typeof q.score === "number" ? `▲ ${q.score}` : null,
          typeof q.answer_count === "number"
            ? `${q.is_answered ? "✓ " : ""}${q.answer_count} answers`
            : null,
          q.tags?.slice(0, 3).map((t) => `#${t}`).join(" "),
        ]
          .filter(Boolean)
          .join(" · ");
        return {
          title: decodeHtmlEntities(q.title),
          description: stats || undefined,
          siteName: "stackoverflow.com",
          faviconUrl: "https://cdn.sstatic.net/Sites/stackoverflow/Img/favicon.ico",
        };
      }
    }
  }

  // Spotify oEmbed
  if (
    host === "open.spotify.com" &&
    parts.length >= 2 &&
    ["track", "album", "playlist", "episode", "show"].includes(parts[0])
  ) {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(rawUrl)}`,
      { signal },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        title?: string;
        thumbnail_url?: string;
      };
      return {
        title: d.title || "Spotify",
        description: `${parts[0][0].toUpperCase() + parts[0].slice(1)} on Spotify`,
        siteName: "open.spotify.com",
        thumbnailUrl: d.thumbnail_url,
        faviconUrl: "https://open.spotify.com/favicon.ico",
      };
    }
  }

  // Vimeo oEmbed
  if (host === "vimeo.com" && parts[0] && /^\d+$/.test(parts[0])) {
    const res = await fetch(
      `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(rawUrl)}`,
      { signal },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      return {
        title: d.title || "Vimeo Video",
        description: d.author_name ? `By ${d.author_name}` : undefined,
        siteName: "vimeo.com",
        thumbnailUrl: d.thumbnail_url,
        faviconUrl: "https://vimeo.com/favicon.ico",
      };
    }
  }

  // Wikipedia summary
  const wikiMatch = host.match(/^([a-z]{2,3})\.wikipedia\.org$/);
  if (wikiMatch && parts[0] === "wiki" && parts[1]) {
    const pageTitle = parts.slice(1).join("/");
    const res = await fetch(
      `https://${wikiMatch[1]}.wikipedia.org/api/rest_v1/page/summary/${pageTitle}`,
      { signal, headers: { "User-Agent": "StashApp/1.0" } },
    );
    if (res.ok) {
      const d = (await res.json()) as {
        title?: string;
        extract?: string;
        thumbnail?: { source?: string };
      };
      return {
        title: d.title || decodeURIComponent(pageTitle).replace(/_/g, " "),
        description: d.extract || undefined,
        siteName: host,
        thumbnailUrl: d.thumbnail?.source,
        faviconUrl: `https://${host}/favicon.ico`,
      };
    }
  }

  // Reddit (blocks cloud HTML scraping with 403; try oEmbed for posts, otherwise derive clean title + favicon)
  if (host === "reddit.com" || host === "old.reddit.com") {
    const faviconUrl =
      "https://www.redditstatic.com/desktop2x/img/favicon/favicon-32x32.png";
    if (parts[0] === "r" && parts[1]) {
      const sub = `r/${parts[1]}`;
      if (parts[2] === "comments" && parts[3]) {
        try {
          const oe = await fetch(
            `https://www.reddit.com/oembed?url=${encodeURIComponent(rawUrl)}`,
            { signal },
          );
          if (oe.ok) {
            const d = (await oe.json()) as {
              title?: string;
              author_name?: string;
            };
            if (d.title) {
              return {
                title: d.title,
                description: d.author_name ? `${sub} · u/${d.author_name}` : sub,
                siteName: "reddit.com",
                faviconUrl,
              };
            }
          }
        } catch {
          // Fall through to slug parser
        }
        const slug = parts[4]
          ? decodeURIComponent(parts[4]).replace(/[-_]+/g, " ")
          : "Post";
        return {
          title: `${sub}: ${slug}`,
          description: "Discussion on Reddit",
          siteName: "reddit.com",
          faviconUrl,
        };
      }
      const sort = parts[2] ? ` (${parts[2]})` : "";
      return {
        title: `${sub}${sort}`,
        description: "Subreddit on Reddit",
        siteName: "reddit.com",
        faviconUrl,
      };
    }
    return {
      title: "Reddit",
      siteName: "reddit.com",
      faviconUrl,
    };
  }

  // Direct image URL
  if (/\.(png|jpe?g|webp|gif|avif)$/i.test(u.pathname)) {
    const fileName = parts[parts.length - 1] || host;
    return {
      title: decodeURIComponent(fileName),
      siteName: host,
      thumbnailUrl: rawUrl,
    };
  }

  // PDF document URL
  if (u.pathname.toLowerCase().endsWith(".pdf")) {
    const rawName = parts[parts.length - 1] || "Document.pdf";
    const cleanName = decodeURIComponent(rawName).replace(/[-_]+/g, " ");
    return {
      title: cleanName,
      description: "PDF document",
      siteName: host,
      faviconUrl: `https://${host}/favicon.ico`,
    };
  }

  return null;
}

/** Fetch Open Graph, Twitter, specialized API, and <title> metadata for a saved link (5 s timeout). */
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
      const specialized = await fetchSpecializedMetadata(
        args.url,
        controller.signal,
      );
      if (specialized) {
        title = specialized.title;
        description = specialized.description;
        siteName = specialized.siteName;
        thumbnailUrl = specialized.thumbnailUrl;
        faviconUrl = specialized.faviconUrl;
      } else {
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
          if (
            contentType.includes("text/html") ||
            contentType.includes("xhtml")
          ) {
            const text = (await res.text()).slice(0, 262_144);
            const ogTitle = extractMeta(text, "property", "og:title");
            const twTitle = extractMeta(text, "name", "twitter:title");
            const docTitle = extractTitleTag(text);
            const rawTitle = ogTitle || twTitle || docTitle;
            title =
              rawTitle && !BLOCKED_TITLE_RE.test(rawTitle)
                ? rawTitle
                : slugFallbackTitle(args.url) || fallbackSite;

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
      }
    } catch {
      // Timeout or network error — fall back to descriptive URL slug or hostname
      title = slugFallbackTitle(args.url) || fallbackSite;
    } finally {
      clearTimeout(timer);
    }

    if (title === fallbackSite) {
      title = slugFallbackTitle(args.url) || fallbackSite;
    }
    if (!faviconUrl && fallbackSite.includes(".")) {
      faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(fallbackSite)}&sz=64`;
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
