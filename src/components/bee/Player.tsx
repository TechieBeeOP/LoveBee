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
  Plus,
  Repeat,
  Repeat1,
  Share,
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
  teal: { play: "rounded-3xl bg-cta text-cta-foreground", skip: "rounded-2xl glass" },
  lime: {
    play: "rounded-full bg-foreground text-background ring-4 ring-primary",
    skip: "rounded-full bg-foreground/85 text-background",
  },
  terra: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-full glass" },
  navy: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-2xl glass" },
  white: { play: "rounded-full bg-primary text-primary-foreground", skip: "rounded-full glass" },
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
      className={cn("press relative grid size-9 place-items-center rounded-full", on ? "text-link" : "text-foreground/70")}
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
    <div className="flex items-center justify-between">
      <IconBtn label="Back to Home" onClick={() => void navigate({ to: "/" })}>
        {theme === "terra" ? <ChevronLeft className="size-4" /> : <ChevronDown className="size-4" />}
      </IconBtn>
      <button
        type="button"
        onClick={() => openSheet({ t: "output" })}
        className="press glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"
      >
        <Volume2 className="size-3.5 text-link" /> Phone speaker
      </button>
      <IconBtn label="Player menu" onClick={() => openSheet({ t: "playerMenu" })}>
        <MoreHorizontal className="size-4" />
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
    <IconBtn label={fav ? "Remove from favourites" : "Add to favourites"} onClick={() => toggleFav(song.id)}>
      <Heart className={cn("size-4", fav && "fill-current text-link")} />
    </IconBtn>
  );
  const meta = (
    <p className={cn("mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted-foreground", !lime && !white && "justify-center")}>
      <span className="truncate">{song.artist}</span>•<span className="truncate">{song.album}</span>•
      <span className={cn("font-semibold", lime && "rounded-full bg-tag px-1.5 py-px text-tag-foreground")}>
        {white ? "MUSIC" : "DOWNLOAD"}
      </span>
    </p>
  );

  const volumeRow = (
    <div className="mt-3 flex items-center gap-2.5">
      <button type="button" aria-label="Mute" onClick={() => setVolume(0)} className="shrink-0">
        <Volume1 className="size-4" />
      </button>
      <Track label="Volume" value={volume} onChange={setVolume} />
      <button type="button" aria-label="Full volume" onClick={() => setVolume(1)} className="shrink-0">
        <Volume2 className="size-4" />
      </button>
    </div>
  );
  const controls = (
    <div className="mt-3 flex items-center justify-between">
      <Toggle label="Shuffle" on={shuffle} onClick={toggleShuffle}>
        <Shuffle className="size-[18px]" />
      </Toggle>
      <button type="button" aria-label="Previous song" onClick={prev} className={cn("press grid size-12 place-items-center", st.skip)}>
        <SkipBack className="size-5 fill-current" />
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={toggle}
        className={cn("press grid size-16 place-items-center shadow-lg", st.play)}
      >
        {playing ? <Pause className="size-6 fill-current" /> : <Play className="size-6 fill-current" />}
      </button>
      <button type="button" aria-label="Next song" onClick={next} className={cn("press grid size-12 place-items-center", st.skip)}>
        <SkipForward className="size-5 fill-current" />
      </button>
      <Toggle
        label={repeat === "off" ? "Repeat off" : repeat === "all" ? "Repeat all" : "Repeat one"}
        on={repeat !== "off"}
        onClick={cycleRepeat}
      >
        {repeat === "one" ? <Repeat1 className="size-[18px]" /> : <Repeat className="size-[18px]" />}
      </Toggle>
    </div>
  );

  const tile = "press glass flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] font-semibold";
  const status = (t: string) => theme === "navy" && <span className="text-[9px] font-medium text-link">{t}</span>;
  const action = (key: ActionKey) => {
    switch (key) {
      case "sleep":
        return (
          <button key={key} type="button" className={tile} onClick={() => openSheet({ t: "sleep" })}>
            <Moon className="size-5" /> Sleep {status(sleeping ? "On" : "Off")}
          </button>
        );
      case "eq":
        return (
          <Link key={key} to="/equalizer" className={tile}>
            <SlidersVertical className="size-5" /> Equalizer {status(eqOn ? "On" : "Off")}
          </Link>
        );
      case "lyrics":
        return (
          <Link key={key} to="/lyrics" className={tile}>
            <Mic2 className="size-5" /> Lyrics
          </Link>
        );
      case "share":
        return (
          <button key={key} type="button" className={tile} onClick={() => void shareSong(song)}>
            <Share2 className="size-5" /> Share {status("Send")}
          </button>
        );
      case "queue":
        return (
          <Link key={key} to="/queue" className={tile}>
            <ListMusic className="size-5" /> Queue {status(`${queue.length} songs`)}
          </Link>
        );
    }
  };

  return (
    <div>
      {top}
      <div
        className={cn(
          "glass mx-auto mt-4 p-2",
          white ? "aspect-square w-full max-w-64 rounded-3xl p-0" : "size-52 rounded-full",
        )}
      >
        <Cover song={song} big className={cn("size-full", white ? "rounded-3xl" : "rounded-full")} />
      </div>

      <div className={cn("mt-4", lime || white ? "flex items-start justify-between gap-2" : "relative text-center")}>
        <div className="min-w-0 flex-1">
          {lime && (
            <span className="glass mb-1 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide">
              NOW PLAYING
            </span>
          )}
          <h1 className={cn("truncate text-lg font-bold leading-tight", !lime && !white && "px-10")}>{song.title}</h1>
          {meta}
        </div>
        {white ? (
          <div className="flex gap-1.5">
            <IconBtn label="Add to playlist" onClick={() => openSheet({ t: "addTo", id: song.id })}>
              <Plus className="size-4" />
            </IconBtn>
            <IconBtn label="Share" onClick={() => void shareSong(song)}>
              <Share className="size-4" />
            </IconBtn>
            {heart}
          </div>
        ) : lime ? (
          heart
        ) : (
          <div className="absolute right-0 top-0">{heart}</div>
        )}
      </div>

      <div className="mt-3">
        {white ? <Track label="Seek" value={frac} onChange={seek} /> : <Wave seed={song.id} value={frac} onChange={seek} />}
        <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-muted-foreground">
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

      {def.actions.length > 0 && <div className="mt-3 grid grid-cols-4 gap-2">{def.actions.map(action)}</div>}

      {def.extra === "upnext" && (
        <Link to="/queue" className="press glass mt-2.5 flex items-center gap-2 rounded-2xl p-2.5">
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
        <Link to="/lyrics" className="press glass mt-2.5 flex items-center gap-2.5 rounded-2xl p-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-link">
            <Music className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold">Lyrics</span>
            <span className="block truncate text-[11px] text-muted-foreground">{firstLine ?? "Tap to add lyrics"}</span>
          </span>
          <ChevronRight className="size-4 text-link" />
        </Link>
      )}
      {def.extra === "lyricsPill" && (
        <div className="mt-2.5 flex justify-center">
          <Link to="/lyrics" className="press glass flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold">
            <Music className="size-3.5" /> Lyrics <ChevronRight className="size-3.5 text-link" />
          </Link>
        </div>
      )}
    </div>
  );
}
