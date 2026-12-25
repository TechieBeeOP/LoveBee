import { Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  ListMusic,
  Mic2,
  Moon,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersVertical,
  Volume1,
  Volume2,
} from "lucide-react";
import { pickFiles, shareSong } from "@/lib/music/actions";
import { fmt, parseLyrics } from "@/lib/music/logic";
import {
  cycleRepeat,
  next,
  openSheet,
  prev,
  seek,
  setVolume,
  toggle,
  toggleFav,
  toggleShuffle,
  useBee,
  useClock,
  useCurrent,
  useSongMap,
} from "@/lib/music/store";
import { THEMES, type ActionKey } from "@/lib/music/themes";
import type { ThemeId } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { Cover } from "./Art";
import { Empty } from "./Common";
import { IconBtn, Track, Wave } from "./Controls";

const STYLE: Record<ThemeId, { play: string; skip: string }> = {
  teal: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
  lime: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
  terra: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
  navy: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
  white: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
};

function Toggle({
  label,
  on,
  onClick,
  children,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
      className={cn("press relative grid size-11 place-items-center rounded-full", on ? "text-link" : "text-foreground/80")}
    >
      {children}
      {on && <span className="absolute bottom-0 size-1 rounded-full bg-current" />}
    </button>
  );
}

export function Player() {
  const theme = useBee((s) => s.theme);
  const song = useCurrent();
  const playing = useBee((s) => s.isPlaying);
  const shuffle = useBee((s) => s.shuffle);
  const repeat = useBee((s) => s.repeat);
  const volume = useBee((s) => s.volume);
  const fav = useBee((s) => (song ? s.favourites.includes(song.id) : false));
  const eqOn = useBee((s) => s.eq.on);
  const sleeping = useBee((s) => s.sleepEndsAt !== null || s.sleepEnd);
  const queue = useBee((s) => s.queue);
  const qi = useBee((s) => s.qi);
  const lyrics = useBee((s) => (song ? s.lyrics[song.id] : undefined));
  const { time, duration } = useClock();
  const map = useSongMap();
  const navigate = useNavigate();
  const def = THEMES[theme];
  const st = STYLE[theme];
  const white = theme === "white";
  const lime = theme === "lime";

  const top = (
    <div className="flex items-center justify-between gap-3">
      <IconBtn className="size-11" label="Back to Home" onClick={() => void navigate({ to: "/" })}>
        {theme === "terra" ? <ChevronLeft className="size-5" /> : <ChevronDown className="size-5" />}
      </IconBtn>
      <button
        type="button"
        onClick={() => openSheet({ t: "output" })}
        className="press glass flex flex-col items-center rounded-full px-5 py-1.5 leading-tight"
      >
        <span className="text-[9px] font-bold tracking-[0.18em] text-link">NOW PLAYING</span>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Volume2 className="size-4 text-link" /> Phone speaker
        </span>
      </button>
      <IconBtn className="size-11" label="Player menu" onClick={() => openSheet({ t: "playerMenu" })}>
        <MoreHorizontal className="size-5" />
      </IconBtn>
    </div>
  );

  if (!song)
    return (
      <div>
        {top}
        <div className="mt-10">
          <Empty>
            Nothing to play yet.{" "}
            <button type="button" className="font-semibold text-link" onClick={pickFiles}>
              Add songs
            </button>
          </Empty>
        </div>
      </div>
    );

  const frac = duration > 0 ? time / duration : 0;
  const upNext = queue.slice(qi + 1).flatMap((id) => map.get(id) ?? []);
  const firstLine = lyrics ? parseLyrics(lyrics).lines[0]?.text : undefined;

  const heart = (
    <IconBtn className="size-11" label={fav ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFav(song.id)}>
      <Heart className={cn("size-5", fav && "fill-current text-link")} />
    </IconBtn>
  );
  const meta = (
    <p className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 text-[13px] text-muted-foreground">
      <span className="truncate">{song.artist}</span>•<span className="truncate">{song.album}</span>•
      <span className={cn("font-semibold", lime && "rounded-full bg-tag px-1.5 py-px text-tag-foreground")}>
        {white ? "MUSIC" : "DOWNLOAD"}
      </span>
    </p>
  );

  const volumeRow = (
    <div className="mt-4 flex items-center gap-3 px-1">
      <button type="button" aria-label="Mute" onClick={() => setVolume(0)} className="shrink-0">
        <Volume1 className="size-5" />
      </button>
      <Track label="Volume" value={volume} onChange={setVolume} />
      <button type="button" aria-label="Full volume" onClick={() => setVolume(1)} className="shrink-0">
        <Volume2 className="size-5" />
      </button>
    </div>
  );
  const controls = (
    <div className="mt-4 flex items-center justify-between px-1">
      <Toggle label="Shuffle" on={shuffle} onClick={toggleShuffle}>
        <Shuffle className="size-6" />
      </Toggle>
      <button type="button" aria-label="Previous song" onClick={prev} className={cn("press grid size-16 place-items-center shadow-lg", st.skip)}>
        <SkipBack className="size-7 fill-current" />
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={toggle}
        className={cn("press grid size-20 place-items-center shadow-xl", st.play)}
      >
        {playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current" />}
      </button>
      <button type="button" aria-label="Next song" onClick={next} className={cn("press grid size-16 place-items-center shadow-lg", st.skip)}>
        <SkipForward className="size-7 fill-current" />
      </button>
      <Toggle
        label={repeat === "off" ? "Repeat off" : repeat === "all" ? "Repeat all" : "Repeat one"}
        on={repeat !== "off"}
        onClick={cycleRepeat}
      >
        {repeat === "one" ? <Repeat1 className="size-6" /> : <Repeat className="size-6" />}
      </Toggle>
    </div>
  );

  const tile = "press glass flex flex-col items-center justify-center gap-1.5 rounded-3xl px-1 py-4 text-[13px] font-semibold";
  const status = (t: string) => theme === "navy" && <span className="text-[9px] font-medium text-link">{t}</span>;
  const action = (key: ActionKey) => {
    switch (key) {
      case "sleep":
        return (
          <button key={key} type="button" className={tile} onClick={() => openSheet({ t: "sleep" })}>
            <Moon className="size-6" /> Sleep {status(sleeping ? "On" : "Off")}
          </button>
        );
      case "eq":
        return (
          <Link key={key} to="/equalizer" className={tile}>
            <SlidersVertical className="size-6" /> Equalizer {status(eqOn ? "On" : "Off")}
          </Link>
        );
      case "lyrics":
        return (
          <Link key={key} to="/lyrics" className={tile}>
            <Mic2 className="size-6" /> Lyrics
          </Link>
        );
      case "share":
        return (
          <button key={key} type="button" className={tile} onClick={() => void shareSong(song)}>
            <Share2 className="size-6" /> Share {status("Send")}
          </button>
        );
      case "queue":
        return (
          <Link key={key} to="/queue" className={tile}>
            <ListMusic className="size-6" /> Queue {status(`${queue.length} songs`)}
          </Link>
        );
    }
  };

  const pills = [song.genre, song.folder, queue.length > 1 ? `${queue.length} songs` : ""].filter(
    (x) => x && x !== "Unknown",
  );

  return (
    <div className="relative flex min-h-full flex-col">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-24 top-16 size-72 rounded-full blur-3xl" style={{ background: "var(--blob-a)" }} />
        <div className="absolute -right-20 top-40 size-72 rounded-full blur-3xl" style={{ background: "var(--blob-b)" }} />
        <div className="absolute -left-20 bottom-24 size-64 rounded-full blur-3xl" style={{ background: "var(--blob-b)" }} />
        <div className="absolute -right-24 bottom-0 size-64 rounded-full blur-3xl" style={{ background: "var(--blob-a)" }} />
      </div>
      <div className="relative">{top}</div>

      <div className="relative grid flex-1 place-items-center py-5">
        <div
          className="glass rounded-full p-2.5 shadow-2xl"
          style={{ width: "min(82vw, 38dvh, 350px)", aspectRatio: "1" }}
        >
          <Cover song={song} big className="size-full rounded-full shadow-inner" />
        </div>
      </div>

      <div className="relative text-center">
        <h1 className="truncate px-12 text-[28px] font-extrabold leading-tight tracking-tight">{song.title}</h1>
        {meta}
        <div className="absolute right-0 top-1">{heart}</div>
        {pills.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            {pills.map((x, i) => (
              <span
                key={`${x}${i}`}
                className={
                  i === 0
                    ? "rounded-full bg-tag px-3 py-1 text-[11px] font-bold text-tag-foreground"
                    : "glass rounded-full px-3 py-1 text-[11px] font-semibold text-muted-foreground"
                }
              >
                {x}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative mt-4">
        <Wave seed={song.id} value={frac} onChange={seek} bars={64} className="h-16" />
        <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
          <span>{fmt(time)}</span>
          <span>{fmt(duration)}</span>
        </div>
      </div>

      {def.volumeFirst ? (
        <>
          {volumeRow}
          {controls}
        </>
      ) : (
        <>
          {controls}
          {volumeRow}
        </>
      )}

      {def.actions.length > 0 && <div className="relative mt-4 grid grid-cols-4 gap-2.5">{def.actions.map(action)}</div>}

      {def.extra === "upnext" && (
        <Link to="/queue" className="press glass relative mt-3 flex items-center gap-3 rounded-3xl p-4">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold">Up Next</div>
            <div className="truncate text-xs">{upNext[0]?.title ?? "Queue is empty"}</div>
            <div className="truncate text-[10px] text-muted-foreground">{upNext[0]?.artist ?? "Add songs to keep listening"}</div>
          </div>
          {upNext.slice(0, 3).map((s, i) => (
            <Cover key={`${s.id}${i}`} song={s} className="size-9 rounded-lg" />
          ))}
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      )}
      {def.extra === "lyricsCard" && (
        <Link to="/lyrics" className="press glass relative mt-3 flex items-center gap-3 rounded-3xl p-4">
          <span className="glass grid size-11 shrink-0 place-items-center rounded-2xl text-link">
            <Music className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">Lyrics</span>
            <span className="block truncate text-xs text-muted-foreground">{firstLine ?? "Tap to add lyrics"}</span>
          </span>
          <ChevronRight className="size-5 text-link" />
        </Link>
      )}
      {def.extra === "lyricsPill" && (
        <div className="relative mt-3 flex justify-center">
          <Link to="/lyrics" className="press glass flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold">
            <Music className="size-3.5" /> Lyrics <ChevronRight className="size-3.5 text-link" />
          </Link>
        </div>
      )}
    </div>
  );
}
