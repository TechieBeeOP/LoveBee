import type { Repeat, Song, SortState } from "./types";

export type LyricLine = { t: number | null; text: string };

/** Parses plain or LRC-style ([mm:ss.xx]) lyrics. */
export function parseLyrics(text: string): { timed: boolean; lines: LyricLine[] } {
  const lines: LyricLine[] = [];
  let timed = false;
  for (const raw of text.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
    const body = raw.replace(/\[\d{1,2}:\d{2}(?:[.:]\d{1,3})?\]/g, "").trim();
    if (stamps.length) {
      timed = true;
      for (const m of stamps) {
        const frac = m[3] ? Number(`0.${m[3]}`) : 0;
        lines.push({ t: Number(m[1]) * 60 + Number(m[2]) + frac, text: body });
      }
    } else if (body) {
      lines.push({ t: null, text: body });
    }
  }
  if (timed) lines.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  return { timed, lines };
}

export function activeLine(lines: LyricLine[], time: number): number {
  let idx = -1;
  lines.forEach((l, i) => {
    if (l.t !== null && l.t <= time) idx = i;
  });
  return idx;
}

/** Index to play after `idx` finishes on its own; null means stop. */
export function nextIndex(len: number, idx: number, repeat: Repeat): number | null {
  if (len === 0) return null;
  if (repeat === "one") return idx;
  if (idx + 1 < len) return idx + 1;
  return repeat === "all" ? 0 : null;
}

export function shuffleKeepFirst(ids: string[], first: string, rnd: () => number = Math.random) {
  const rest = ids.filter((id, i) => !(id === first && i === ids.indexOf(first)));
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const a = rest[i];
    const b = rest[j];
    if (a !== undefined && b !== undefined) {
      rest[i] = b;
      rest[j] = a;
    }
  }
  return ids.includes(first) ? [first, ...rest] : rest;
}

export function sortSongs(
  songs: Song[],
  sort: SortState,
  counts: Record<string, number>,
  favs: string[],
): Song[] {
  const list = songs.filter((s) => (sort.only === "fav" ? favs.includes(s.id) : true));
  const dir = sort.desc ? -1 : 1;
  const val = (s: Song): string | number =>
    sort.key === "title"
      ? s.title.toLowerCase()
      : sort.key === "artist"
        ? s.artist.toLowerCase()
        : sort.key === "duration"
          ? s.duration
          : sort.key === "plays"
            ? (counts[s.id] ?? 0)
            : s.addedAt;
  return [...list].sort((a, b) => {
    const x = val(a);
    const y = val(b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir;
  });
}

export function searchSongs(songs: Song[], q: string): Song[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return songs;
  return songs.filter((x) => { const hay = `${x.title} ${x.artist} ${x.album} ${x.genre} ${x.folder}`.toLowerCase(); return words.every((w) => hay.includes(w)); });
}

export function fmt(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(s / 3600);
  return h > 0 ? `${h}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtLong(sec: number): string {
  const m = Math.round(sec / 60);
  if (m < 1) return `${Math.round(sec)}s`;
  return m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m} min`;
}

export function ago(at: number, now: number): string {
  const d = Math.floor((now - at) / 86400000);
  if (d <= 0) return "Today";
  return d === 1 ? "Yesterday" : `${d}d ago`;
}
