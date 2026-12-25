import { Link, useRouter } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Shuffle } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { playSongs, shuffleAll, useSongs } from "@/lib/music/store";
import type { Song } from "@/lib/music/types";
import { Cover } from "./Art";
import { IconBtn } from "./Controls";
import { SongRow } from "./SongRow";

export function PageHeader({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="mb-3 flex items-center gap-2">
      <IconBtn
        label="Back"
        onClick={() =>
          window.history.length > 1 ? router.history.back() : void router.navigate({ to: "/" })
        }
      >
        <ChevronLeft className="size-4" />
      </IconBtn>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold">{title}</h1>
        {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5 text-center text-xs text-muted-foreground">{children}</div>
  );
}

export function SongList({
  songs,
  empty,
  sub,
  progress,
  large = false,
}: {
  songs: Song[];
  empty: string;
  sub?: (s: Song) => string;
  progress?: (s: Song) => number;
  large?: boolean;
}) {
  const ids = useMemo(() => songs.map((s) => s.id), [songs]);
  // Incremental rendering: first paint stays light even with thousands of
  // scanned songs; more rows mount as the sentinel scrolls into view.
  const [shown, setShown] = useState(60);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => { setShown(60); }, [songs]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= songs.length) return;
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) setShown((n) => n + 80); }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, songs.length]);
  if (!songs.length) return <Empty>{empty}</Empty>;
  return (
    <div>
      {songs.slice(0, shown).map((s) => (
        <SongRow
          key={s.id}
          song={s}
          context={ids}
          large={large}
          {...(sub ? { sub: sub(s) } : {})}
          {...(progress ? { progress: progress(s) } : {})}
        />
      ))}
      {shown < songs.length && <div ref={sentinel} aria-hidden className="h-10" />}
    </div>
  );
}

export function PlayBar({ ids }: { ids: string[] }) {
  return (
    <div className="mb-3 flex gap-2">
      <button
        type="button"
        onClick={() => playSongs(ids, ids[0])}
        className="press flex flex-1 items-center justify-center gap-1.5 rounded-full bg-cta py-2 text-xs font-semibold text-cta-foreground shadow"
      >
        <Play className="size-3.5 fill-current" /> Play all
      </button>
      <button
        type="button"
        onClick={() => shuffleAll(ids)}
        className="press glass flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold"
      >
        <Shuffle className="size-3.5" /> Shuffle
      </button>
    </div>
  );
}

export type GroupType = "artists" | "albums" | "genres" | "folders";
export const GROUP_TITLES: Record<GroupType, string> = {
  artists: "Artists",
  albums: "Albums",
  genres: "Genres",
  folders: "Folders",
};
export const isGroupType = (v: string): v is GroupType => v in GROUP_TITLES;

export function groupSongs(songs: Song[], type: GroupType) {
  const key = (s: Song) =>
    type === "artists" ? s.artist : type === "albums" ? s.album : type === "genres" ? s.genre : s.folder;
  const map = new Map<string, Song[]>();
  for (const s of songs) { const k = key(s); const arr = map.get(k); if (arr) arr.push(s); else map.set(k, [s]); }
  return [...map.entries()]
    .map(([name, list]) => ({ name, songs: list }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function GroupList({ type }: { type: GroupType }) {
  const songs = useSongs();
  const groups = useMemo(() => groupSongs(songs, type), [songs, type]);
  if (!groups.length) return <Empty>Nothing here yet. Songs on this device will appear here.</Empty>;
  return (
    <div>
      {groups.map((g) => (
        <Link
          key={g.name}
          to="/group/$type/$name"
          params={{ type, name: g.name }}
          className="glass mb-1.5 flex items-center gap-2.5 rounded-2xl p-1.5 pr-2"
        >
          <Cover song={g.songs[0]} className="size-10 rounded-xl" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold">{g.name}</div>
            <div className="text-[11px] text-muted-foreground">
              {g.songs.length} song{g.songs.length === 1 ? "" : "s"}
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      ))}
    </div>
  );
}

export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-1.5 mt-4 flex items-center justify-between">
      <h2 className="text-sm font-bold">{title}</h2>
      {children}
    </div>
  );
}
