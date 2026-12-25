import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  ListMusic,
  Mic2,
  Moon,
  Clock,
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
import { shareSong } from "@/lib/music/actions";
import { fmt, parseLyrics } from "@/lib/music/logic";
import { getAudioOutputs } from "@/lib/music/native";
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
import { Dots, IconBtn, Track, Wave } from "./Controls";

const STYLE: Record<ThemeId, { play: string; skip: string }> = {
  teal: { play: "rounded-[28%] bg-cta text-cta-foreground", skip: "rounded-[28%] glass" },
  lime: { play: "rounded-full bg-neutral-900 text-lime-300 ring-4 ring-lime-300/70", skip: "rounded-[28%] glass" },
  terra: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-full glass" },
  navy: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-full glass" },
  white: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-full glass" },
  beige: { play: "rounded-full glass text-foreground", skip: "rounded-full text-foreground" },
  crimson: { play: "rounded-full bg-cta text-cta-foreground", skip: "rounded-full glass" },
  universal: { play: "rounded-full bg-gradient-to-br from-sky-400 to-amber-300 text-slate-800", skip: "rounded-full glass" },
  emerald: { play: "rounded-[32%] bg-white text-slate-900", skip: "rounded-full glass" },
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


// Isolated tick subscribers: progress/volume updates re-render only these
// small sections, never the whole player (artwork, glass, actions).
function ProgressSection({ songId, kind, lime }: { songId: string; kind: string; lime: boolean }) {
  const { time, duration } = useClock();
  const frac = duration > 0 ? time / duration : 0;
  return (
    <div className="relative mt-4">
      {kind === "waveThick" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={40} variant="thick" className="h-16" />
      ) : kind === "dots" ? (
        <Dots value={frac} onChange={seek} className="h-16" />
      ) : kind === "eq" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={56} variant="eq" className="h-16" />
      ) : kind === "wave" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={64} className="h-16" />
      ) : (
        <Track label="Song progress" value={frac} onChange={seek} className="h-8" />
      )}
      <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
        <span>{fmt(time)}</span>
        <span>{lime ? `-${fmt(Math.max(0, duration - time))}` : fmt(duration)}</span>
      </div>
    </div>
  );
}

function VolumeRow({ variant }: { variant: "standard" | "pill" | "thin" }) {
  const volume = useBee((s) => s.volume);
  return (
    <div className="mt-4 flex items-center gap-3 px-1">
      <button type="button" aria-label="Mute" onClick={() => setVolume(0)} className="shrink-0">
        <Volume1 className="size-5" />
      </button>
      <Track label="Volume" value={volume} onChange={setVolume} variant={variant} />
      <button type="button" aria-label="Full volume" onClick={() => setVolume(1)} className="shrink-0">
        <Volume2 className="size-5" />
      </button>
    </div>
  );
}

export function Player() {
  const theme = useBee((s) => s.theme);
  const song = useCurrent();
  const playing = useBee((s) => s.isPlaying);
  const shuffle = useBee((s) => s.shuffle);
  const repeat = useBee((s) => s.repeat);
  const fav = useBee((s) => (song ? s.favourites.includes(song.id) : false));
  const eqOn = useBee((s) => s.eq.on);
  const sleeping = useBee((s) => s.sleepEndsAt !== null || s.sleepEnd);
  const queue = useBee((s) => s.queue);
  const qi = useBee((s) => s.qi);
  const lyrics = useBee((s) => (song ? s.lyrics[song.id] : undefined));
  const map = useSongMap();
  const navigate = useNavigate();
  const def = THEMES[theme];
  const st = STYLE[theme];
  const white = theme === "white";
  const artBg = theme === "emerald" || theme === "universal";
  const [artColor, setArtColor] = useState<string | null>(null);
  const [outputName, setOutputName] = useState("Phone speaker");
  useEffect(() => {
    let live = true;
    const refresh = () => getAudioOutputs()
      .then((outs) => { if (live) setOutputName(outs.find((o) => o.active)?.name ?? "Phone speaker"); })
      .catch(() => undefined);
    void refresh();
    const iv = setInterval(refresh, 5000);
    return () => { live = false; clearInterval(iv); };
  }, []);
  useEffect(() => {
    if (!artBg || !song) { setArtColor(null); return; }
    const hues = [190, 130, 45, 20, 280, 340];
    const fallback = `hsl(${hues[(song.art ?? 0) % hues.length]} 75% 45%)`;
    if (!song.coverUrl) { setArtColor(fallback); return; }
    let live = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 24;
        const ctx = c.getContext("2d"); if (!ctx) throw new Error("no ctx");
        ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0, 0, 24, 24).data;
        let r=0,g=0,b=0,n=0;
        for (let i=0;i<d.length;i+=16){ r+=d[i]??0; g+=d[i+1]??0; b+=d[i+2]??0; n++; }
        if (live) setArtColor(`rgb(${Math.round(r/n)} ${Math.round(g/n)} ${Math.round(b/n)})`);
      } catch { if (live) setArtColor(fallback); }
    };
    img.onerror = () => { if (live) setArtColor(fallback); };
    img.src = song.coverUrl;
    return () => { live = false; };
  }, [artBg, song?.id, song?.coverUrl, song?.art]);
  const lime = theme === "lime";
  const gesture = useRef<{ id: number; x: number; y: number; onArtwork: boolean } | null>(null);
  const swipe = {
    onPointerDown: (e: React.PointerEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, a, input, select, textarea, [role="slider"]')) { gesture.current = null; return; }
      gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, onArtwork: !!el.closest("[data-artwork]") };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const g = gesture.current;
      if (!g || g.id !== e.pointerId) return;
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (Math.abs(dy) < 70 || Math.abs(dy) < Math.abs(dx) * 1.2) return;
      gesture.current = null;
      if (dy > 0 && g.onArtwork) void navigate({ to: "/" });
      else if (dy < 0) void navigate({ to: "/queue" });
    },
    onPointerUp: () => { gesture.current = null; },
    onPointerCancel: () => { gesture.current = null; },
  };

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
          <Volume2 className="size-4 shrink-0 text-link" /> <span className="max-w-36 truncate">{outputName}</span>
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
          <Empty>No songs found on this device yet.</Empty>
        </div>
      </div>
    );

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
      <button type="button" onClick={() => openSheet({ t: "addTo", id: song.id })} className={cn("press font-semibold", lime && "rounded-full bg-tag px-1.5 py-px text-tag-foreground")}>
        {(song.genre && song.genre !== "Unknown" ? song.genre : "Music").toUpperCase()}
      </button>
    </p>
  );

  const volumeRow = <VolumeRow variant={def.volume} />;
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

  const tile = def.actionStyle === "circle" ? "press flex flex-col items-center justify-center gap-1.5 text-[12px] font-semibold [&>svg]:glass [&>svg]:size-16 [&>svg]:rounded-full [&>svg]:p-5" : "press glass flex flex-col items-center justify-center gap-1.5 rounded-3xl px-1 py-4 text-[13px] font-semibold";
  const status = (t: string) => (theme === "navy" || theme === "universal") && <span className="text-[9px] font-medium text-link">{t}</span>;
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
      case "sleepTimer":
        return (<button key={key} type="button" className={tile} onClick={() => openSheet({ t: "sleep" })}><Clock className="size-6" /> Sleep Timer {status(sleeping ? "On" : "Off")}</button>);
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
    <div className="relative flex min-h-full touch-pan-x flex-col" {...swipe}>
      {artBg && (
        <div aria-hidden className="pointer-events-none absolute -inset-x-4 -top-4 bottom-0 overflow-hidden" style={{ background: artColor ?? "var(--background)" }}>
          {song.coverUrl && <img src={song.coverUrl} alt="" className="size-full scale-125 object-cover opacity-70 blur-2xl" />}
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent, ${artColor ?? "transparent"} 78%)`, opacity: 0.85 }} />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-24 top-16 size-72 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-a), transparent)" }} />
        <div className="absolute -right-20 top-40 size-72 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-b), transparent)" }} />
        <div className="absolute -left-20 bottom-24 size-64 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-b), transparent)" }} />
        <div className="absolute -right-24 bottom-0 size-64 ambient-blob rounded-full" style={{ background: "radial-gradient(closest-side, var(--blob-a), transparent)" }} />
      </div>
      <div className="relative">{top}</div>

      <div data-artwork className="relative grid flex-1 place-items-center py-5">
        {def.artwork === "fade" ? (
          /* Terracotta: wide artwork, clear at the top, bottom fading into the background */
          <div className="relative w-full" style={{ aspectRatio: "4 / 3" }}>
            <Cover
              song={song}
              big
              className="size-full rounded-t-[34px] [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"
            />
          </div>
        ) : def.artwork === "rectangle" ? (
          /* Navy Coral: wide rounded-rectangle artwork with a glass border */
          <div className="glass w-full rounded-[34px] p-2 shadow-2xl" style={{ aspectRatio: "4 / 3" }}>
            <Cover song={song} big className="size-full rounded-[27px] shadow-inner" />
          </div>
        ) : lime ? (
          /* Lime: circular artwork inside a clear liquid-glass ring */
          <div
            className="relative rounded-full p-[11px]"
            style={{
              width: "min(82vw, 38dvh, 350px)",
              aspectRatio: "1",
              background:
                "linear-gradient(145deg, rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.08) 38%, rgb(197 241 53 / 0.18) 72%, rgb(255 255 255 / 0.4))",
              border: "1px solid rgb(255 255 255 / 0.75)",
              boxShadow:
                "0 24px 50px rgb(90 110 20 / 0.28), inset 0 2px 3px rgb(255 255 255 / 0.95), inset 0 -10px 18px rgb(120 140 40 / 0.22), inset 8px 0 16px rgb(255 255 255 / 0.35)",
              backdropFilter: "blur(10px) saturate(1.4)",
              WebkitBackdropFilter: "blur(10px) saturate(1.4)",
            }}
          >
            <div aria-hidden className="pointer-events-none absolute inset-[4px] rounded-full border border-white/60" />
            <div aria-hidden className="pointer-events-none absolute left-[9%] top-[5%] h-[34%] w-[52%] -rotate-12 rounded-full bg-white/35 blur-md" />
            <Cover song={song} big className="relative size-full rounded-full shadow-inner ring-1 ring-white/70" />
          </div>
        ) : (
          <div className={cn("glass p-2.5 shadow-2xl", def.artwork === "circle" ? "rounded-full" : "rounded-[28px] w-full")} style={def.artwork === "circle" ? { width: "min(82vw, 38dvh, 350px)", aspectRatio: "1" } : { aspectRatio: "1" }}>
            <Cover song={song} big className={cn("size-full shadow-inner", def.artwork === "circle" ? "rounded-full" : "rounded-[22px]")} />
          </div>
        )}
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

      <ProgressSection songId={song.id} kind={lime ? "eq" : def.progress} lime={lime} />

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
            <div className="truncate text-[10px] text-muted-foreground">{upNext[0]?.artist ?? "No more songs in queue"}</div>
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
