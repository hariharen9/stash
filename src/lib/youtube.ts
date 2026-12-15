/** Extract an 11-character YouTube video ID from watch, youtu.be, shorts, live, or embed URLs. */
export function extractYouTubeId(rawUrl: string): string | null {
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

/** Parse ?t=123, ?t=1m30s, or ?start=90 into seconds. */
export function parseYouTubeStartSeconds(rawUrl: string): number | null {
  try {
    const u = new URL(rawUrl);
    const raw = u.searchParams.get("t") ?? u.searchParams.get("start");
    if (!raw) return null;
    if (/^\d+$/.test(raw)) return Number(raw);
    const m = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
    if (!m) return null;
    const secs =
      Number(m[1] ?? 0) * 3600 +
      Number(m[2] ?? 0) * 60 +
      Number(m[3] ?? 0);
    return secs > 0 ? secs : null;
  } catch {
    return null;
  }
}

/** Format seconds into M:SS or H:MM:SS. */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
