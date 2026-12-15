import { extractYouTubeId, parseYouTubeStartSeconds } from "./youtube";

export type LinkKind =
  | "youtube"
  | "github"
  | "x"
  | "reddit"
  | "npm"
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
  wiki?: { lang: string; title: string };
}

const BADGE_STYLE: Record<LinkKind, { label: string; color: string }> = {
  youtube: { label: "▶ youtube", color: "#ff6b6b" },
  github: { label: "github", color: "#d0bfff" },
  x: { label: "𝕏 post", color: "#dee2e6" },
  reddit: { label: "reddit", color: "#ffa94d" },
  npm: { label: "npm", color: "#ffa8a8" },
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
      const pkg = parts[1].startsWith("@") && parts[2]
        ? `${parts[1]}/${parts[2]}`
        : parts[1];
      return {
        kind: "npm",
        badgeLabel: BADGE_STYLE.npm.label,
        badgeColor: BADGE_STYLE.npm.color,
        npmPkg: pkg,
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
