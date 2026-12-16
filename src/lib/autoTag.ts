import { detectLinkMeta, type LinkKind } from "./linkKinds";
import type { DomainTagRule } from "./types";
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

/** Compute automatic #tags for a URL from linkKinds and user-defined domain rules. */
export function computeAutoTags(
  url: string,
  opts: { enabled: boolean; domainRules?: DomainTagRule[] },
): string[] {
  if (!opts.enabled) return [];
  const tags = new Set<string>();

  const meta = detectLinkMeta(url);
  const kindTag = KIND_DEFAULT_TAG[meta.kind];
  if (kindTag) tags.add(kindTag);

  const host = getHostname(url).toLowerCase();
  for (const rule of opts.domainRules ?? []) {
    const cleanDomain = rule.domain.trim().toLowerCase().replace(/^www\./, "");
    const cleanTag = rule.tag.trim().toLowerCase().replace(/^#/, "");
    if (!cleanDomain || !cleanTag) continue;
    if (host === cleanDomain || host.endsWith(`.${cleanDomain}`)) {
      tags.add(cleanTag);
    }
  }

  return [...tags];
}
