import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  FolderPlus,
  History,
  Info,
  Layers,
  ListMusic,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersVertical,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { ago, fmtLong, sortSongs } from "@/lib/music/logic";
import {
  clearHistory,
  clearUpcoming,
  deletePlaylist,
  jumpTo,
  moveQueue,
  openSheet,
  removeFromQueue,
  rescanSongs,
  setDark,
  setTheme,
  useBee,
  useSongMap,
  useSongs,
} from "@/lib/music/store";
import { THEMES, THEME_ORDER } from "@/lib/music/themes";
import type { Song } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { Avatar, Cover } from "./Art";
import {
  Empty,
  GROUP_TITLES,
  GroupList,
  PageHeader,
  PlayBar,
  SectionHead,
  SongList,
  groupSongs,
  isGroupType,
  type GroupType,
} from "./Common";
import { IconBtn } from "./Controls";
import { PlaylistCards } from "./Home";

export function Queue() {
  const [showAll, setShowAll] = useState(false);
  const queue = useBee((s) => s.queue);
  const qi = useBee((s) => s.qi);
  const map = useSongMap();
  const small = "press grid size-7 place-items-center rounded-full glass disabled:opacity-30";
  return (
    <div>
      <PageHeader title="Queue" sub={`${queue.length} songs`}>
        <button type="button" onClick={clearUpcoming} className="text-[11px] font-semibold text-link">
          Clear up next
        </button>
      </PageHeader>
      {queue.length === 0 && <Empty>The queue is empty. Play a song to start one.</Empty>}
      {(showAll ? queue : queue.slice(0, 120)).map((id, i) => {
        const s = map.get(id);
        if (!s) return null;
        const now = i === qi;
        return (
          <div key={`${id}-${i}`} className={cn("glass mb-1.5 flex items-center gap-2 rounded-2xl p-1.5 [content-visibility:auto] [contain-intrinsic-size:auto_52px]", now && "ring-1 ring-wave/60")}>
            <button type="button" onClick={() => jumpTo(i)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label={`Play ${s.title}`}>
              <Cover song={s} className="size-9 rounded-lg" />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{s.title}</span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {now ? "Now playing" : i > qi ? `Up next • ${s.artist}` : s.artist}
                </span>
              </span>
            </button>
            <button type="button" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => moveQueue(i, -1)} className={small}>
              <ArrowUp className="size-3.5" />
            </button>
            <button type="button" aria-label={`Move ${s.title} down`} disabled={i === queue.length - 1} onClick={() => moveQueue(i, 1)} className={small}>
              <ArrowDown className="size-3.5" />
            </button>
            <button type="button" aria-label={`Remove ${s.title} from queue`} disabled={now} onClick={() => removeFromQueue(i)} className={small}>
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
      {!showAll && queue.length > 120 && (
        <button type="button" onClick={() => setShowAll(true)} className="press glass w-full rounded-2xl py-2.5 text-xs font-semibold">
          Show all {queue.length} songs
        </button>
      )}
    </div>
  );
}

function SettingRow({ icon: Icon, label, sub, onClick, right, danger = false }: {
  icon: LucideIcon;
  label: string;
  sub?: string;
  onClick?: () => void;
  right?: ReactNode;
  danger?: boolean;
}) {
  const inner = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className={cn("block text-[13px] font-semibold", danger && "text-destructive")}>{label}</span>
        {sub && <span className="block truncate text-[11px] text-muted-foreground">{sub}</span>}
      </span>
      {right ?? <ChevronRight className="size-4 text-muted-foreground" />}
    </>
  );
  const cls = "glass mb-1.5 flex w-full items-center gap-2.5 rounded-2xl p-2";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, "press")}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export function SettingsScreen() {
  const theme = useBee((s) => s.theme);
  const dark = useBee((s) => s.dark);
  const glass = useBee((s) => s.glass);
  const eq = useBee((s) => s.eq);
  const sleeping = useBee((s) => s.sleepEndsAt !== null || s.sleepEnd);
  const total = useSongs().length;
  const navigate = useNavigate();
  useEffect(() => {
    if (window.location.hash === "#theme")
      document.getElementById("theme")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  return (
    <div>
      <PageHeader title="Profile & Settings" />
      <div className="glass flex items-center gap-3 rounded-2xl p-2.5">
        <Avatar className="size-12" />
        <div>
          <div className="text-sm font-bold">Music lover</div>
          <div className="text-[11px] text-muted-foreground">{total} songs on this device • no account needed</div>
        </div>
      </div>

      <div id="theme" className="scroll-mt-4"><SectionHead title="Theme" /></div>
      <div className="grid grid-cols-2 gap-2">
        {THEME_ORDER.map((id) => {
          const t = THEMES[id];
          return (
            <button
              key={id}
              type="button"
              aria-pressed={theme === id}
              onClick={() => setTheme(id)}
              className={cn("press glass rounded-2xl p-2 text-left", theme === id && "ring-2 ring-wave")}
            >
              <span className="flex h-8 overflow-hidden rounded-lg border border-border">
                {t.swatch.map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="mt-1 block text-xs font-semibold">{t.name}</span>
              <span className="block text-[10px] text-muted-foreground">{theme === id ? "Selected" : "Tap to apply"}</span>
            </button>
          );
        })}
      </div>

      <SectionHead title="Playback & library" />
      <SettingRow icon={Moon} label="Dark mode" sub={dark ? "Dark" : "Day"} right={<Switch aria-label="Dark mode" checked={dark} onCheckedChange={setDark} />} />
      <SettingRow icon={Layers} label="Glass and blur" sub={theme === "crimson" ? "Crimson Dark is flat only" : glass ? "Glass effect on" : "Flat theme"} onClick={() => void navigate({ to: "/glass" })} />
      <SettingRow icon={SlidersVertical} label="Equalizer" sub={eq.on ? `On • ${eq.preset}` : "Off"} onClick={() => void navigate({ to: "/equalizer" })} />
      <SettingRow icon={Moon} label="Sleep Timer" sub={sleeping ? "On" : "Off"} onClick={() => openSheet({ t: "sleep" })} />
      <SettingRow icon={RefreshCw} label="Rescan Songs" sub="Find songs on this device again" onClick={() => void rescanSongs()} />
      <SettingRow icon={FolderPlus} label="Manage Library" sub="Rescan and see your songs" onClick={() => void navigate({ to: "/library" })} />
      <SettingRow icon={History} label="Clear History" sub="Forget recently played songs" onClick={clearHistory} />
      <SettingRow icon={RotateCcw} label="Reset App Data" sub="Delete all songs and settings" danger onClick={() => openSheet({ t: "reset" })} />
      <SettingRow icon={Info} label="About LoveBee" sub="Version 1.0" onClick={() => openSheet({ t: "about" })} />
    </div>
  );
}

export function Library() {
  const songs = useSongs();
  const favs = useBee((s) => s.favourites.length);
  const playlists = useBee((s) => s.playlists.length);
  const counts = useBee((s) => s.playCounts);
  const hist = useBee((s) => s.history.length);
  const links: [string, string, number][] = [
    ["songs", "All songs", songs.length],
    ["favourites", "Favourites", favs],
    ["most", "Most played", Object.keys(counts).length],
    ["history", "History", hist],
  ];
  return (
    <div>
      <PageHeader title="Library" sub={`${songs.length} songs • ${fmtLong(songs.reduce((a, s) => a + s.duration, 0))}`}>
        <button type="button" onClick={() => void rescanSongs()} className="press flex items-center gap-1 rounded-full bg-cta px-3 py-1.5 text-[11px] font-semibold text-cta-foreground shadow">
          <RefreshCw className="size-3.5" /> Rescan
        </button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-2">
        {links.map(([kind, label, n]) => (
          <Link key={kind} to="/list/$kind" params={{ kind }} className="press glass rounded-2xl p-2.5 text-xs font-semibold">
            {label} ({n})
          </Link>
        ))}
        <Link to="/playlists" className="press glass col-span-2 rounded-2xl p-2.5 text-xs font-semibold">
          Playlists ({playlists})
        </Link>
      </div>
      <SectionHead title="Folders" />
      <GroupList type="folders" />
      <SectionHead title={`Songs (${songs.length})`} />
      <SongList songs={songs} empty="No songs found on this device yet. Tap Rescan after allowing audio permission." />
    </div>
  );
}

export function Browse() {
  const types: GroupType[] = ["genres", "artists", "albums", "folders"];
  return (
    <div>
      <PageHeader title="Browse" sub="Find music by genre, artist, album or folder" />
      {types.map((t) => (
        <section key={t}>
          <SectionHead title={GROUP_TITLES[t]} />
          <GroupList type={t} />
        </section>
      ))}
    </div>
  );
}

export function Playlists() {
  return (
    <div>
      <PageHeader title="Playlists">
        <IconBtn label="New playlist" onClick={() => openSheet({ t: "plName" })}>
          <Plus className="size-4" />
        </IconBtn>
      </PageHeader>
      <PlaylistCards grid />
    </div>
  );
}

const playlistRoute = getRouteApi("/playlists/$id");
export function PlaylistScreen() {
  const { id } = playlistRoute.useParams();
  const pl = useBee((s) => s.playlists.find((p) => p.id === id));
  const map = useSongMap();
  const navigate = useNavigate();
  if (!pl)
    return (
      <div>
        <PageHeader title="Playlist" />
        <Empty>This playlist no longer exists.</Empty>
      </div>
    );
  const songs = pl.songIds.flatMap((x) => map.get(x) ?? []);
  return (
    <div>
      <PageHeader title={pl.name} sub={`${songs.length} songs • ${fmtLong(songs.reduce((a, s) => a + s.duration, 0))}`}>
        <IconBtn label="Rename playlist" onClick={() => openSheet({ t: "plName", id })}>
          <Pencil className="size-4" />
        </IconBtn>
        <IconBtn
          label="Delete playlist"
          onClick={() => {
            deletePlaylist(id);
            void navigate({ to: "/playlists" });
          }}
        >
          <Trash2 className="size-4" />
        </IconBtn>
      </PageHeader>
      <PlayBar ids={songs.map((s) => s.id)} />
      <button type="button" onClick={() => openSheet({ t: "pickSongs", id })} className="press glass mb-2 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold">
        <ListMusic className="size-3.5" /> Add or remove songs
      </button>
      <SongList songs={songs} empty="This playlist is empty. Tap “Add or remove songs”." />
    </div>
  );
}

const listRoute = getRouteApi("/list/$kind");
export function ListScreen() {
  const { kind } = listRoute.useParams();
  const songs = useSongs();
  const map = useSongMap();
  const sort = useBee((s) => s.sort);
  const counts = useBee((s) => s.playCounts);
  const favs = useBee((s) => s.favourites);
  const history = useBee((s) => s.history);
  const view = useMemo((): { title: string; list: Song[]; empty: string; sub?: (s: Song) => string } => {
    if (kind === "favourites")
      return { title: "Favourites", list: favs.flatMap((x) => map.get(x) ?? []), empty: "No favourites yet. Tap the heart on a song to add it." };
    if (kind === "most")
      return {
        title: "Most Played",
        list: songs.filter((s) => (counts[s.id] ?? 0) > 0).sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)),
        empty: "Play some songs and your most played will show here.",
        sub: (s) => `${counts[s.id] ?? 0} plays`,
      };
    if (kind === "history")
      return {
        title: "History",
        list: history.flatMap((h) => map.get(h.id) ?? []),
        empty: "Nothing played yet.",
        sub: (s) => ago(history.find((h) => h.id === s.id)?.at ?? Date.now(), Date.now()),
      };
    if (kind === "recent")
      return { title: "Recently Added", list: [...songs].sort((a, b) => b.addedAt - a.addedAt), empty: "No songs yet." };
    return { title: "Songs", list: sortSongs(songs, sort, counts, favs), empty: "No songs match this filter." };
  }, [kind, songs, map, sort, counts, favs, history]);
  return (
    <div>
      <PageHeader title={view.title} sub={`${view.list.length} songs`}>
        {kind === "songs" && (
          <button type="button" onClick={() => openSheet({ t: "filter" })} className="text-[11px] font-semibold text-link">
            Sort & filter
          </button>
        )}
        {kind === "history" && view.list.length > 0 && (
          <button type="button" onClick={clearHistory} className="text-[11px] font-semibold text-link">
            Clear
          </button>
        )}
      </PageHeader>
      {view.list.length > 0 && <PlayBar ids={view.list.map((s) => s.id)} />}
      <SongList songs={view.list} empty={view.empty} {...(view.sub ? { sub: view.sub } : {})} />
    </div>
  );
}

const groupRoute = getRouteApi("/group/$type/$name");
export function GroupScreen() {
  const { type, name } = groupRoute.useParams();
  const songs = useSongs();
  const list = useMemo(
    () => (isGroupType(type) ? (groupSongs(songs, type).find((g) => g.name === name)?.songs ?? []) : []),
    [songs, type, name],
  );
  return (
    <div>
      <PageHeader title={name} sub={`${list.length} songs`} />
      {list.length > 0 && <PlayBar ids={list.map((s) => s.id)} />}
      <SongList songs={list} empty="No songs here." />
    </div>
  );
}
