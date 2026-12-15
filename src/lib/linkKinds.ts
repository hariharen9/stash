import { extractYouTubeId, parseYouTubeStartSeconds } from "./youtube";

export type LinkKind =
  | "youtube"
  | "github"
  | "x"
  | "reddit"
  | "npm"
  | "pypi"
  | "hn"
  | "stackoverflow"
  | "spotify"
  | "vimeo"
  | "figma"
  | "wikipedia"
  | "pdf"
  | "image"
  | "link";

export interface LinkMeta {
  kind: LinkKind;
  badgeLabel: string;
  badgeColor: string;
  ytId?: string;
  ytStart?: number | null;
  ghRepo?: { owner: string; repo: string };
  xPost?: { user: string; id: string };
  npmPkg?: string;
  pypiPkg?: string;
  hnId?: string;
  soId?: string;
  spotifyEmbed?: string;
  vimeoId?: string;
  figmaUrl?: string;
  wiki?: { lang: string; title: string };
}

const BADGE_STYLE: Record<LinkKind, { label: string; color: string }> = {
  youtube: { label: "▶ youtube", color: "#ff6b6b" },
  github: { label: "github", color: "#d0bfff" },
  x: { label: "𝕏 post", color: "#dee2e6" },
  reddit: { label: "reddit", color: "#ffa94d" },
  npm: { label: "npm", color: "#ffa8a8" },
  pypi: { label: "pypi", color: "#74c0fc" },
  hn: { label: "Y hacker news", color: "#ff922b" },
  stackoverflow: { label: "stackoverflow", color: "#ffd43b" },
  spotify: { label: "♫ spotify", color: "#69db7c" },
  vimeo: { label: "▶ vimeo", color: "#4dabf7" },
  figma: { label: "figma", color: "#f783ac" },
  wikipedia: { label: "wiki", color: "#e9ecef" },
  pdf: { label: "pdf", color: "#ffc9c9" },
  image: { label: "image", color: "#ff7eb6" },
  link: { label: "link", color: "#74c0fc" },
};

/** Classify a URL into a specialized link kind with extracted identifiers. */
export function detectLinkMeta(rawUrl: string): LinkMeta {
  const ytId = extractYouTubeId(rawUrl);
  if (ytId) {
    return {
      kind: "youtube",
      badgeLabel: BADGE_STYLE.youtube.label,
      badgeColor: BADGE_STYLE.youtube.color,
      ytId,
      ytStart: parseYouTubeStartSeconds(rawUrl),
    };
  }

  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    const parts = u.pathname.split("/").filter(Boolean);

    if (host === "github.com" && parts.length >= 2) {
      return {
        kind: "github",
        badgeLabel: BADGE_STYLE.github.label,
        badgeColor: BADGE_STYLE.github.color,
        ghRepo: { owner: parts[0], repo: parts[1] },
      };
    }

    if (
      (host === "x.com" || host === "twitter.com") &&
      parts.length >= 3 &&
      parts[1] === "status" &&
      /^\d+$/.test(parts[2])
    ) {
      return {
        kind: "x",
        badgeLabel: BADGE_STYLE.x.label,
        badgeColor: BADGE_STYLE.x.color,
        xPost: { user: parts[0], id: parts[2] },
      };
    }

    if (host === "reddit.com" || host === "old.reddit.com") {
      return {
        kind: "reddit",
        badgeLabel: BADGE_STYLE.reddit.label,
        badgeColor: BADGE_STYLE.reddit.color,
      };
    }

    if (host === "npmjs.com" && parts[0] === "package" && parts[1]) {
      const pkg =
        parts[1].startsWith("@") && parts[2]
          ? `${parts[1]}/${parts[2]}`
          : parts[1];
      return {
        kind: "npm",
        badgeLabel: BADGE_STYLE.npm.label,
        badgeColor: BADGE_STYLE.npm.color,
        npmPkg: pkg,
      };
    }

    if (host === "pypi.org" && parts[0] === "project" && parts[1]) {
      return {
        kind: "pypi",
        badgeLabel: BADGE_STYLE.pypi.label,
        badgeColor: BADGE_STYLE.pypi.color,
        pypiPkg: parts[1],
      };
    }

    if (host === "news.ycombinator.com" && parts[0] === "item") {
      const id = u.searchParams.get("id");
      if (id && /^\d+$/.test(id)) {
        return {
          kind: "hn",
          badgeLabel: BADGE_STYLE.hn.label,
          badgeColor: BADGE_STYLE.hn.color,
          hnId: id,
        };
      }
    }

    if (
      host === "stackoverflow.com" &&
      parts[0] === "questions" &&
      parts[1] &&
      /^\d+$/.test(parts[1])
    ) {
      return {
        kind: "stackoverflow",
        badgeLabel: BADGE_STYLE.stackoverflow.label,
        badgeColor: BADGE_STYLE.stackoverflow.color,
        soId: parts[1],
      };
    }

    if (
      host === "open.spotify.com" &&
      parts.length >= 2 &&
      ["track", "album", "playlist", "episode", "show"].includes(parts[0])
    ) {
      return {
        kind: "spotify",
        badgeLabel: BADGE_STYLE.spotify.label,
        badgeColor: BADGE_STYLE.spotify.color,
        spotifyEmbed: `https://open.spotify.com/embed/${parts[0]}/${parts[1]}`,
      };
    }

    if (host === "vimeo.com" && parts[0] && /^\d+$/.test(parts[0])) {
      return {
        kind: "vimeo",
        badgeLabel: BADGE_STYLE.vimeo.label,
        badgeColor: BADGE_STYLE.vimeo.color,
        vimeoId: parts[0],
      };
    }

    if (
      host === "figma.com" &&
      parts.length >= 2 &&
      ["file", "design", "proto", "board"].includes(parts[0])
    ) {
      return {
        kind: "figma",
        badgeLabel: BADGE_STYLE.figma.label,
        badgeColor: BADGE_STYLE.figma.color,
        figmaUrl: rawUrl,
      };
    }

    const wikiMatch = host.match(/^([a-z]{2,3})\.wikipedia\.org$/);
    if (wikiMatch && parts[0] === "wiki" && parts[1]) {
      return {
        kind: "wikipedia",
        badgeLabel: BADGE_STYLE.wikipedia.label,
        badgeColor: BADGE_STYLE.wikipedia.color,
        wiki: { lang: wikiMatch[1], title: parts.slice(1).join("/") },
      };
    }

    const lowerPath = u.pathname.toLowerCase();
    if (lowerPath.endsWith(".pdf")) {
      return {
        kind: "pdf",
        badgeLabel: BADGE_STYLE.pdf.label,
        badgeColor: BADGE_STYLE.pdf.color,
      };
    }

    if (/\.(png|jpe?g|webp|gif|avif)$/i.test(lowerPath)) {
      return {
        kind: "image",
        badgeLabel: BADGE_STYLE.image.label,
        badgeColor: BADGE_STYLE.image.color,
      };
    }
  } catch {
    // Fall back to generic link
  }

  return {
    kind: "link",
    badgeLabel: BADGE_STYLE.link.label,
    badgeColor: BADGE_STYLE.link.color,
  };
}
