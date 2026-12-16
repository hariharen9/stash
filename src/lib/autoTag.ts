import { detectLinkMeta, type LinkKind } from "./linkKinds";
import type { DomainTagRule, KeywordTagRule } from "./types";
import { getHostname } from "./url";

const KIND_DEFAULT_TAG: Partial<Record<LinkKind, string>> = {
  youtube: "video",
  vimeo: "video",
  spotify: "music",
  github: "repo",
  npm: "dev",
  pypi: "python",
  stackoverflow: "dev",
  hn: "reading",
  wikipedia: "reading",
  figma: "design",
  pdf: "pdf",
  reddit: "reddit",
  x: "social",
};

const BUILTIN_PORTAL_TAGS: ReadonlyArray<{
  match: (host: string) => boolean;
  tags: string[];
}> = [
  { match: (h) => h === "99acres.com" || h.endsWith(".99acres.com"), tags: ["housing", "99acres"] },
  { match: (h) => h === "magicbricks.com" || h.endsWith(".magicbricks.com"), tags: ["housing", "magicbricks"] },
  { match: (h) => h === "housing.com" || h.endsWith(".housing.com"), tags: ["housing"] },
  { match: (h) => h === "nobroker.in" || h.endsWith(".nobroker.in"), tags: ["housing", "nobroker"] },
  { match: (h) => h === "squareyards.com" || h.endsWith(".squareyards.com"), tags: ["housing"] },
  { match: (h) => h === "commonfloor.com" || h.endsWith(".commonfloor.com"), tags: ["housing"] },
];

/** Compute automatic #tags for a URL from linkKinds, built-in portals, domain rules, and keyword rules. */
export function computeAutoTags(
  url: string,
  opts: {
    enabled: boolean;
    domainRules?: DomainTagRule[];
    keywordRules?: KeywordTagRule[];
    extraText?: string;
  },
): string[] {
  if (!opts.enabled) return [];
  const tags = new Set<string>();

  const meta = detectLinkMeta(url);
  const kindTag = KIND_DEFAULT_TAG[meta.kind];
  if (kindTag) tags.add(kindTag);

  const host = getHostname(url).toLowerCase();
  for (const portal of BUILTIN_PORTAL_TAGS) {
    if (portal.match(host)) {
      for (const t of portal.tags) tags.add(t);
    }
  }

  for (const rule of opts.domainRules ?? []) {
    const cleanDomain = rule.domain.trim().toLowerCase().replace(/^www\./, "");
    const cleanTag = rule.tag.trim().toLowerCase().replace(/^#/, "");
    if (!cleanDomain || !cleanTag) continue;
    if (host === cleanDomain || host.endsWith(`.${cleanDomain}`)) {
      tags.add(cleanTag);
    }
  }

  const haystack = `${url} ${opts.extraText ?? ""}`.toLowerCase();
  for (const rule of opts.keywordRules ?? []) {
    const kw = rule.keyword.trim().toLowerCase();
    const cleanTag = rule.tag.trim().toLowerCase().replace(/^#/, "");
    if (!kw || !cleanTag) continue;
    if (haystack.includes(kw)) {
      tags.add(cleanTag);
    }
  }

  return [...tags];
}
