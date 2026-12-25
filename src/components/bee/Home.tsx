import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Bookmark,
  ChevronDown,
  ChevronRight,
  Heart,
  History,
  ListMusic,
  Play,
  Plus,
  Search,
  Shuffle,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { ago, fmtLong, searchSongs, sortSongs } from "@/lib/music/logic";
import {
  addFavs,
  addToQueue,
  openSheet,
  playSongs,
  setSearch,
  shuffleAll,
  useBee,
  useSongMap,
  useSongs,
} from "@/lib/music/store";
import { THEMES } from "@/lib/music/themes";
import type { Playlist, Song, ThemeId } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { Avatar, BeeLogo, Cover } from "./Art";
import { Empty, GroupList, SectionHead, SongList } from "./Common";
import { IconBtn } from "./Controls";

const CATS = ["All", "Songs", "Playlists", "Favourites", "Artists", "Albums", "Genres", "Folders"] as const;
type Cat = (typeof CATS)[number];
const useHome = create<{ cat: Cat }>()(() => ({ cat: "All" }));

const FEATURED: Record<ThemeId, { tag: string; title: string; sub: string }> = {
  lime: { tag: "FEATURED • NEW RELEASE", title: "Feel the Beat All Day Long", sub: "Curated hits, fresh albums and top charts." },
  terra: { tag: "FEATURED • TOP MIX", title: "Evening Chill Mix", sub: "Relaxing beats for your night" },
  teal: { tag: "FEATURED PLAYLIST", title: "Golden Hour Vibes", sub: "Chill Beats for Your Day" },
  navy: { tag: "FEATURED ★", title: "Golden Hour Vibes", sub: "LoveBee Picks" },
  white: { tag: "FEATURED", title: "Golden Hour Vibes", sub: "LoveBee Picks" },
  beige: { tag: "FEATURED • TOP MIX", title: "Evening Chill Mix", sub: "Relaxing beats for your night" },
  crimson: { tag: "FEATURED", title: "Sweet but Psycho", sub: "The hit you can't stop playing" },
  universal: { tag: "FOR YOU", title: "Golden Hour", sub: "Your daily loop" },
  emerald: { tag: "QUICK PICKS", title: "Dance Like", sub: "Your folders and albums" },
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};
const focusSearch = () => document.getElementById("bee-search")?.focus();

function Header() {
  const theme = useBee((s) => s.theme);
  const unread = useBee((s) => s.unread);
  const navigate = useNavigate();
  return (
    <header className="flex items-center gap-2">
      <BeeLogo />
      <div className="min-w-0 flex-1 leading-none">
        <div className="text-xl font-extrabold tracking-tight">Bee</div>
        <div className={cn("text-[11px] font-semibold text-link", theme === "terra" && "tracking-[0.3em]", theme === "lime" && "uppercase tracking-widest")}>
          Music
        </div>
      </div>
      {(theme === "navy" || theme === "white") && (
        <IconBtn label="Search" onClick={focusSearch}>
          <Search className="size-4" />
        </IconBtn>
      )}
      <IconBtn label="Notifications" onClick={() => openSheet({ t: "notes" })} className="relative">
        <Bell className="size-4" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-cta ring-2 ring-card" />}
      </IconBtn>
      <button
        type="button"
        aria-label="Profile and settings"
        onClick={() => void navigate({ to: "/settings" })}
        className="press shrink-0 rounded-full ring-2 ring-card"
      >
        <Avatar className="size-9" />
      </button>
    </header>
  );
}

function Intro() {
  const theme = useBee((s) => s.theme);
  const favs = useBee((s) => s.favourites.length);
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const h = "text-xl font-bold leading-tight tracking-tight";
  if (theme === "white")
    return (
      <div className="mt-3">
        <p className="text-[11px] text-muted-foreground">{date}</p>
        <h1 className={h}>{greeting()}</h1>
        <p className="text-[11px] text-muted-foreground">Bee Music • Your Library</p>
      </div>
    );
  if (theme === "navy")
    return (
      <div className="mt-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-link">{date}</p>
        <h1 className={h}>
          {greeting()},<br />
          let's <span className="text-link">listen.</span>
        </h1>
      </div>
    );
  if (theme === "terra" || theme === "beige")
    return (
      <div className="mt-3 flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-link">{greeting()} 🎧</p>
          <h1 className={h}>
            Feel the music,
            <br />
            every day.
          </h1>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Your favourite songs in one place.</p>
        </div>
        <Link
          to="/list/$kind"
          params={{ kind: "favourites" }}
          className="press flex shrink-0 items-center gap-2 rounded-2xl bg-cta px-3 py-2 text-cta-foreground shadow-lg"
        >
          <Heart className="size-4 fill-current" />
          <span className="leading-tight">
            <span className="block text-sm font-bold">{favs}</span>
            <span className="block text-[10px]">Liked songs</span>
          </span>
        </Link>
      </div>
    );
  if (theme === "universal")
    return (<div className="mt-3"><p className="text-[11px] text-muted-foreground">{greeting()}</p><h1 className={h}>Let's find your <span className="underline decoration-cta decoration-4 underline-offset-4">loop.</span></h1></div>);
  if (theme === "emerald") return null;
  return (
    <div className="mt-3">
      <p className="text-[11px] text-muted-foreground">{greeting()},</p>
      <h1 className={h}>{THEMES[theme].headline}</h1>
    </div>
  );
}

function SearchBar() {
  const storeSearch = useBee((s) => s.search);
  const [text, setText] = useState(storeSearch);
  useEffect(() => { setText(storeSearch); }, [storeSearch]);
  useEffect(() => {
    if (text === storeSearch) return;
    const t = setTimeout(() => setSearch(text), 180);
    return () => clearTimeout(t);
  }, [text, storeSearch]);
  return (
    <div className="mt-3 flex gap-2">
      <label className="glass flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          id="bee-search"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search songs, artists…"
          aria-label="Search songs and artists"
          className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-hidden placeholder:text-muted-foreground"
        />
      </label>
      <button
        type="button"
        aria-label="Sort and filter"
        onClick={() => openSheet({ t: "filter" })}
        className="press grid size-9 shrink-0 place-items-center rounded-2xl bg-cta text-cta-foreground shadow"
      >
        <SlidersHorizontal className="size-4" />
      </button>
    </div>
  );
}

function Pills() {
  const cat = useHome((s) => s.cat);
  return (
    <div className="no-scrollbar -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4">
      {CATS.map((c) => (
        <button
          key={c}
          type="button"
          aria-pressed={cat === c}
          onClick={() => useHome.setState({ cat: c })}
          className={cn(
            "press shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium",
            cat === c ? "bg-primary text-primary-foreground shadow" : "glass",
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

function QuickActions({ ids }: { ids: string[] }) {
  const pill = "press flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold";
  return (
    <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4">
      <button type="button" onClick={() => shuffleAll(ids)} className={cn(pill, "bg-cta text-cta-foreground shadow")}>
        <Shuffle className="size-3.5" /> Shuffle All
      </button>
      <Link to="/list/$kind" params={{ kind: "most" }} className={cn(pill, "glass")}>
        <TrendingUp className="size-3.5" /> Most Played
      </Link>
      <Link to="/list/$kind" params={{ kind: "history" }} className={cn(pill, "glass")}>
        <History className="size-3.5" /> History
      </Link>
    </div>
  );
}

function SeeAll({ kind }: { kind?: string }) {
  const cls = "flex items-center gap-0.5 text-[11px] font-semibold text-link";
  return kind ? (
    <Link to="/list/$kind" params={{ kind }} className={cls}>
      See all <ChevronRight className="size-3.5" />
    </Link>
  ) : (
    <Link to="/playlists" className={cls}>
      See all <ChevronRight className="size-3.5" />
    </Link>
  );
}

function Featured({ songs, playlist }: { songs: Song[]; playlist: Playlist | undefined }) {
  const theme = useBee((s) => s.theme);
  const navigate = useNavigate();
  const f = FEATURED[theme];
  const ids = songs.map((s) => s.id);
  const total = songs.reduce((a, s) => a + s.duration, 0);
  const artLeft = theme === "teal" || theme === "navy";
  const open = () =>
    playlist ? void navigate({ to: "/playlists/$id", params: { id: playlist.id } }) : void navigate({ to: "/playlists" });
  return (
    <section
      aria-label="Featured playlist"
      className="relative mt-3 overflow-hidden rounded-3xl bg-feature p-3.5 text-feature-foreground shadow-lg"
    >
      <div aria-hidden className="absolute -right-8 -top-10 size-28 rounded-full bg-feature-accent opacity-80" />
      <div className={cn("relative flex items-center gap-3", !artLeft && "flex-row-reverse")}>
        <button type="button" aria-label="Open featured playlist" onClick={open} className="press shrink-0"><Cover song={songs[0]} big className={cn("size-20 shadow-lg", artLeft ? "rounded-2xl" : "rounded-full")} /></button>
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-md bg-feature-accent px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-cta-foreground">
            {f.tag}
          </span>
          <button type="button" onClick={open} className="mt-1 block text-left text-base font-bold leading-tight">{f.title}</button>
          <p className="text-[11px] opacity-85">{f.sub}</p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              aria-label="Play featured playlist"
              onClick={() => playSongs(ids, ids[0])}
              className="press grid size-8 shrink-0 place-items-center rounded-full bg-feature-accent text-cta-foreground shadow"
            >
              <Play className="size-3.5 fill-current" />
            </button>
            {theme === "navy" && (
              <button
                type="button"
                onClick={() => addToQueue(ids)}
                className="press flex items-center gap-1 rounded-full border border-feature-foreground/40 px-2.5 py-1 text-[11px] font-semibold"
              >
                <Plus className="size-3" /> Add
              </button>
            )}
            <span className="truncate text-[11px] opacity-85">
              {songs.length} songs • {fmtLong(total)}
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label={theme === "navy" ? "Add featured songs to favourites" : "Open featured playlist"}
        onClick={theme === "navy" ? () => addFavs(ids) : open}
        className={cn(
          "press absolute grid size-7 place-items-center rounded-full bg-feature-foreground/25 backdrop-blur",
          theme === "navy" ? "bottom-3 right-3" : "right-3 top-3",
        )}
      >
        {theme === "navy" ? <Heart className="size-3.5 fill-current" /> : <Bookmark className="size-3.5" />}
      </button>
    </section>
  );
}

export function PlaylistCards({ grid = false }: { grid?: boolean }) {
  const playlists = useBee((s) => s.playlists);
  const map = useSongMap();
  return (
    <div className={grid ? "grid grid-cols-2 gap-2" : "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4"}>
      {playlists.map((p) => {
        const first = p.songIds.map((id) => map.get(id)).find(Boolean);
        return (
          <Link
            key={p.id}
            to="/playlists/$id"
            params={{ id: p.id }}
            className={cn("press glass rounded-2xl p-1.5", !grid && "w-28 shrink-0")}
          >
            {first ? (
              <Cover song={first} className="aspect-[4/3] w-full rounded-xl" />
            ) : (
              <div className="grid aspect-[4/3] w-full place-items-center rounded-xl bg-muted">
                <ListMusic className="size-5 text-muted-foreground" />
              </div>
            )}
            <div className="mt-1 truncate px-0.5 text-xs font-semibold">{p.name}</div>
            <div className="px-0.5 text-[10px] text-muted-foreground">{p.songIds.filter((id) => map.has(id)).length} songs</div>
          </Link>
        );
      })}
      <button
        type="button"
        onClick={() => openSheet({ t: "plName" })}
        className={cn(
          "press glass flex flex-col items-center justify-center gap-1 rounded-2xl p-3 text-[11px] font-semibold text-muted-foreground",
          !grid && "w-24 shrink-0",
        )}
      >
        <Plus className="size-5" /> New playlist
      </button>
    </div>
  );
}

function SmartCards() {
  const favs = useBee((s) => s.favourites.length);
  const played = useBee((s) => Object.keys(s.playCounts).length);
  const total = useSongs().length;
  const cards = [
    { kind: "favourites", label: "Favourites", n: favs, icon: Heart },
    { kind: "most", label: "Most Played", n: played, icon: Play },
    { kind: "recent", label: "Recently Added", n: total, icon: ListMusic },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {cards.map((c) => (
        <Link key={c.kind} to="/list/$kind" params={{ kind: c.kind }} className="press">
          <div className="glass grid aspect-square place-items-center rounded-2xl">
            <c.icon className="size-6 fill-current" />
          </div>
          <div className="mt-1 truncate text-xs font-semibold">{c.label}</div>
          <div className="text-[10px] text-muted-foreground">{c.n} songs</div>
        </Link>
      ))}
    </div>
  );
}

export function Home() {
  const theme = useBee((s) => s.theme);
  const cat = useHome((s) => s.cat);
  const search = useBee((s) => s.search);
  const sort = useBee((s) => s.sort);
  const counts = useBee((s) => s.playCounts);
  const favs = useBee((s) => s.favourites);
  const history = useBee((s) => s.history);
  const positions = useBee((s) => s.positions);
  const playlists = useBee((s) => s.playlists);
  const songs = useSongs();
  const map = useSongMap();

  const sorted = useMemo(() => sortSongs(songs, sort, counts, favs), [songs, sort, counts, favs]);
  const ids = useMemo(() => songs.map((s) => s.id), [songs]);
  const featuredPl = playlists[0];
  const featured = useMemo(() => {
    const list = (featuredPl?.songIds ?? []).flatMap((id) => map.get(id) ?? []);
    return list.length ? list : songs;
  }, [featuredPl, map, songs]);
  const recent = useMemo(() => {
    const played = history.flatMap((h) => map.get(h.id) ?? []);
    return [...played, ...songs.filter((s) => !played.includes(s))].slice(0, 4);
  }, [history, map, songs]);
  const playedAt = (s: Song) => {
    const at = history.find((h) => h.id === s.id)?.at;
    return at ? ago(at, Date.now()) : "Not played yet";
  };
  const progress = (s: Song) => positions[s.id] ?? 0;
  const sortBtn = (
    <button
      type="button"
      onClick={() => openSheet({ t: "filter" })}
      className="flex items-center gap-0.5 text-[11px] font-semibold text-link"
    >
      Sort <ChevronDown className="size-3.5" />
    </button>
  );
  const noSongs = <Empty>No songs found on this device yet.</Empty>;

  let body;
  if (search.trim()) {
    const found = searchSongs(sorted, search);
    body = (
      <>
        <SectionHead title={`Results for "${search.trim()}"`}>
          <button type="button" className="text-[11px] font-semibold text-link" onClick={() => setSearch("")}>
            Clear
          </button>
        </SectionHead>
        <SongList songs={found} empty="No songs match your search." />
      </>
    );
  } else if (cat === "Songs") {
    body = (
      <>
        <SectionHead title={`Songs (${sorted.length})`}>{sortBtn}</SectionHead>
        <SongList songs={sorted} empty="No songs match this filter." />
      </>
    );
  } else if (cat === "Playlists") {
    body = (
      <>
        <SectionHead title="Playlists" />
        <PlaylistCards grid />
      </>
    );
  } else if (cat === "Favourites") {
    body = (
      <>
        <SectionHead title="Favourites" />
        <SongList
          songs={favs.flatMap((id) => map.get(id) ?? [])}
          empty="No favourites yet. Tap the heart on a song to add it."
        />
      </>
    );
  } else if (cat !== "All") {
    const type = cat === "Artists" ? "artists" : cat === "Albums" ? "albums" : cat === "Genres" ? "genres" : "folders";
    body = (
      <>
        <SectionHead title={cat} />
        <GroupList type={type} />
      </>
    );
  } else if (!songs.length) {
    body = <div className="mt-4">{noSongs}</div>;
  } else if (theme === "beige" || theme === "crimson") {
    body = (<><Featured songs={featured} playlist={featuredPl} /><SectionHead title={theme==="crimson"?"Recently Played":"Playlists"}>{theme==="crimson"?<SeeAll kind="history"/>:<SeeAll/>}</SectionHead>{theme==="crimson"?<SongList songs={recent.slice(0,4)} empty="" />:<PlaylistCards />}<SectionHead title="Songs"><SeeAll kind="songs" /></SectionHead><SongList songs={sorted.slice(0,4)} empty="" /></>);
  } else if (theme === "universal") {
    body = (<><SectionHead title="For You"><SeeAll /></SectionHead><PlaylistCards /><SectionHead title="Your Library"><SeeAll kind="songs" /></SectionHead><SongList songs={sorted.slice(0,4)} empty="" /></>);
  } else if (theme === "emerald") {
    body = (<><SectionHead title="Quick Picks" /><SongList songs={sorted.slice(0,4)} empty="" /><SectionHead title="Folders" /><GroupList type="folders" /><SectionHead title="Recent Albums"><SeeAll kind="songs" /></SectionHead><PlaylistCards /></>);
  } else if (theme === "white") {
    body = (
      <>
        <SectionHead title="Recently Played">
          <SeeAll kind="history" />
        </SectionHead>
        <SongList songs={recent} empty="" large />
        <SectionHead title="Your Playlists">
          <SeeAll />
        </SectionHead>
        <SmartCards />
      </>
    );
  } else if (theme === "teal") {
    body = (
      <>
        <Featured songs={featured} playlist={featuredPl} />
        <SectionHead title="Recently Played">
          <SeeAll kind="history" />
        </SectionHead>
        <SongList songs={recent.slice(0, 3)} empty="" sub={playedAt} progress={progress} />
        <SectionHead title="Playlists For You">
          <SeeAll />
        </SectionHead>
        <PlaylistCards />
      </>
    );
  } else if (theme === "terra") {
    body = (
      <>
        <Featured songs={featured} playlist={featuredPl} />
        <SectionHead title="Playlists">
          <SeeAll />
        </SectionHead>
        <PlaylistCards />
        <SectionHead title="Songs">
          <SeeAll kind="songs" />
        </SectionHead>
        <SongList songs={sorted.slice(0, 4)} empty="No songs match this filter." />
      </>
    );
  } else if (theme === "navy") {
    body = (
      <>
        <SectionHead title="Featured Playlist">
          <SeeAll />
        </SectionHead>
        <div className="-mt-3">
          <Featured songs={featured} playlist={featuredPl} />
        </div>
        <SectionHead title="Popular Songs">{sortBtn}</SectionHead>
        <SongList songs={sorted.slice(0, 5)} empty="No songs match this filter." />
      </>
    );
  } else {
    body = (
      <>
        <Featured songs={featured} playlist={featuredPl} />
        <SectionHead title="Top Songs">
          <SeeAll kind="songs" />
        </SectionHead>
        <SongList songs={sorted.slice(0, 4)} empty="No songs match this filter." />
        <SectionHead title="Popular Playlists">
          <SeeAll />
        </SectionHead>
        <PlaylistCards />
      </>
    );
  }

  return (
    <div>
      <Header />
      <Intro />
      <SearchBar />
      <Pills />
      <QuickActions ids={ids} />
      {body}
    </div>
  );
}
