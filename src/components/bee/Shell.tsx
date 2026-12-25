import { Link, linkOptions, useNavigate, useRouter, useRouterState, type LinkProps } from "@tanstack/react-router";
import {
  Bookmark,
  Compass,
  Heart,
  Home,
  LayoutGrid,
  ListMusic,
  Mic,
  Music,
  Pause,
  Play,
  Settings,
  Search,
  Folder,
  SkipBack,
  SkipForward,
  User,
  type LucideIcon,
} from "lucide-react";
import { memo, useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { voiceSearch } from "@/lib/music/actions";
import {
  initBee,
  next,
  prev,
  seek,
  setSearch,
  toggle,
  useBee,
  useClock,
  useCurrent,
} from "@/lib/music/store";
import { THEMES, type NavKey } from "@/lib/music/themes";
import { exitApp, onBackButton } from "@/lib/music/native";
import { openSheet } from "@/lib/music/store";
import { cn } from "@/lib/utils";
import { BeeLogo, Cover } from "./Art";
import { Track } from "./Controls";
import { Sheets } from "./Sheets";

const NAV: Record<Exclude<NavKey, "mic">, { label: string; icon: LucideIcon; path: string; link: LinkProps }> = {
  home: { label: "Home", icon: Home, path: "/", link: linkOptions({ to: "/" }) },
  browse: { label: "Browse", icon: LayoutGrid, path: "/browse", link: linkOptions({ to: "/browse" }) },
  discover: { label: "Discover", icon: Compass, path: "/browse", link: linkOptions({ to: "/browse" }) },
  library: { label: "Library", icon: Bookmark, path: "/library", link: linkOptions({ to: "/library" }) },
  favourites: {
    label: "Favourites",
    icon: Heart,
    path: "/list/favourites",
    link: linkOptions({ to: "/list/$kind", params: { kind: "favourites" } }),
  },
  profile: { label: "Profile", icon: User, path: "/settings", link: linkOptions({ to: "/settings" }) },
  settings: { label: "Settings", icon: Settings, path: "/settings", link: linkOptions({ to: "/settings" }) },
  playlists: {
    label: "Playlists",
    icon: ListMusic,
    path: "/playlists",
    link: linkOptions({ to: "/playlists" }),
  },
  search: { label: "Search", icon: Search, path: "/", link: linkOptions({ to: "/" }) },
  folders: { label: "Folders", icon: Folder, path: "/library", link: linkOptions({ to: "/library" }) },
  songs: {
    label: "Songs",
    icon: Music,
    path: "/list/songs",
    link: linkOptions({ to: "/list/$kind", params: { kind: "songs" } }),
  },
};

const BottomNav = memo(function BottomNav({ path }: { path: string }) {
  const theme = useBee((s) => s.theme);
  const navigate = useNavigate();
  return (
    <nav aria-label="Main" className="glass mt-1.5 flex items-center justify-around rounded-3xl p-1">
      {THEMES[theme].nav.map((key) => {
        if (key === "mic")
          return (
            <button
              key={key}
              type="button"
              aria-label="Voice search"
              onClick={() =>
                voiceSearch((t) => {
                  setSearch(t);
                  void navigate({ to: "/" });
                })
              }
              className="press -mt-4 grid size-11 place-items-center rounded-full bg-cta text-cta-foreground shadow-lg"
            >
              <Mic className="size-5" />
            </button>
          );
        const item = NAV[key];
        const active = item.path === "/" ? path === "/" : path.startsWith(item.path);
        const Icon = item.icon;
        return (
          <Link
            key={key}
            {...item.link}
            onClick={key === "search" ? () => setTimeout(() => document.getElementById("bee-search")?.focus(), 80) : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "press flex min-w-14 flex-col items-center gap-0.5 rounded-2xl px-2.5 py-1.5 text-[10px] font-medium",
              active ? "bg-nav-active text-nav-active-foreground" : "text-muted-foreground",
            )}
          >
            <Icon className="size-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
});

// Only this tiny component re-renders on the progress tick, not the whole
// mini player (cover, buttons, nav).
function MiniProgress() {
  const { time, duration } = useClock();
  return (
    <Track
      label="Song progress"
      value={duration > 0 ? time / duration : 0}
      onChange={seek}
      thumb={false}
      className="mini-track h-2.5"
    />
  );
}

function MiniPlayer({ onPlayer }: { onPlayer: boolean }) {
  const song = useCurrent();
  const playing = useBee((s) => s.isPlaying);
  const navigate = useNavigate();
  if (!song) return null;
  const open = () => {
    if (!onPlayer) void navigate({ to: "/player" });
  };
  const btn = "press grid size-8 shrink-0 place-items-center rounded-full";
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Open player"
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) open();
      }}
      className="relative flex cursor-pointer items-center gap-2 rounded-2xl border border-white/20 bg-mini p-1.5 pr-2 text-mini-foreground shadow-lg backdrop-blur-md"
    >
      <Cover song={song} className="size-9 rounded-xl" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-semibold">{song.title}</div>
        <div className="truncate text-[10px] opacity-75">{song.artist}</div>
        <MiniProgress />
      </div>
      <button type="button" aria-label="Previous song" className={btn} onClick={(e) => (e.stopPropagation(), prev())}>
        <SkipBack className="size-4 fill-current" />
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        className={cn(btn, "size-9 bg-mini-accent text-mini-accent-foreground")}
        onClick={(e) => (e.stopPropagation(), toggle())}
      >
        {playing ? (
          <Pause className="size-4 fill-current" />
        ) : (
          <Play className="size-4 fill-current" />
        )}
      </button>
      <button type="button" aria-label="Next song" className={btn} onClick={(e) => (e.stopPropagation(), next())}>
        <SkipForward className="size-4 fill-current" />
      </button>
    </div>
  );
}

const FULL = ["/player", "/equalizer", "/lyrics", "/queue"];

export function Shell({ children }: { children: ReactNode }) {
  const ready = useBee((s) => s.ready);
  const theme = useBee((s) => s.theme);
  const dark = useBee((s) => s.dark);
  const glass = useBee((s) => s.glass);
  const sheet = useBee((s) => s.sheet);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  useEffect(() => {
    void initBee();
  }, []);
  useEffect(
    () =>
      onBackButton(() => {
        if (sheet) openSheet(null);
        else if (path !== "/") { if (window.history.length > 1) router.history.back(); else void router.navigate({ to: "/" }); }
        else exitApp();
      }),
    [sheet, path, router],
  );
  return (
    <div data-theme={theme} className={cn("min-h-dvh bg-muted text-foreground", dark && "dark", glass && theme !== "crimson" && "glass-on")}>
      <div className="relative mx-auto flex h-dvh max-w-[430px] flex-col overflow-hidden bg-background shadow-2xl">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-16 size-64 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-a), transparent)" }} />
          <div className="absolute -right-24 top-1/3 size-72 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-b), transparent)" }} />
          <div className="absolute -left-16 bottom-10 size-60 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-a), transparent)" }} />
        </div>
        {ready ? (
          <>
            <main className="no-scrollbar relative flex-1 overflow-y-auto overscroll-contain px-4 pb-3 [scroll-behavior:auto] [-webkit-overflow-scrolling:touch]" style={{ paddingTop: "calc(max(env(safe-area-inset-top, 0px), 28px) + 0.75rem)" }}>{children}</main>
            <div className="relative px-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.5rem)" }}>
              {path !== "/player" && <MiniPlayer onPlayer={false} />}
              {!FULL.includes(path) && <BottomNav path={path} />}
            </div>
            <Sheets />
          </>
        ) : (
          <div className="relative grid flex-1 place-items-center">
            <div className="flex flex-col items-center gap-2">
              <BeeLogo className="size-14" />
              <p className="text-sm font-bold">LoveBee</p>
            </div>
          </div>
        )}
        <Toaster position="top-center" />
      </div>
    </div>
  );
}
