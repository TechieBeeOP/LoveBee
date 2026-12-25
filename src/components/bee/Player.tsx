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
import { applySystemBars, getAudioOutputs } from "@/lib/music/native";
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
function ProgressSection({ songId, kind, lime, trackVariant, light }: { songId: string; kind: string; lime: boolean; trackVariant?: "gradient" | "thinWhite" | "pill"; light?: boolean }) {
  const { time, duration } = useClock();
  const frac = duration > 0 ? time / duration : 0;
  return (
    <div className="relative mt-2">
      {kind === "waveThick" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={40} variant="thick" className="h-11" />
      ) : kind === "dots" ? (
        <Dots value={frac} onChange={seek} className="h-11" />
      ) : kind === "eq" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={56} variant="eq" className="h-11" />
      ) : kind === "wave" ? (
        <Wave seed={songId} value={frac} onChange={seek} bars={64} className="h-11" />
      ) : (
        <Track label="Song progress" value={frac} onChange={seek} variant={trackVariant ?? "standard"} className={trackVariant ? "h-9" : "h-8"} />
      )}
      <div className={cn("mt-0.5 flex justify-between text-xs tabular-nums", light ? "text-white/85" : "text-muted-foreground")}>
        <span>{fmt(time)}</span>
        <span>{lime ? `-${fmt(Math.max(0, duration - time))}` : fmt(duration)}</span>
      </div>
    </div>
  );
}

function VolumeRow({ variant }: { variant: "standard" | "pill" | "thin" }) {
  const volume = useBee((s) => s.volume);
  return (
    <div className="flex w-full items-center gap-2 px-1">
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
  const dark = useBee((s) => s.dark);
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
  useEffect(() => {
    if (!artBg || !artColor) return;
    const m = artColor.match(/\d+/g);
    const hex = m && m.length >= 3 ? "#" + m.slice(0,3).map((x) => Number(x).toString(16).padStart(2,"0")).join("") : theme === "emerald" ? "#0b6b9a" : "#eaf4ff";
    void applySystemBars(theme === "emerald" || dark, hex);
  }, [artBg, artColor, theme, dark]);
  const lime = theme === "lime";
  // Artwork themes: liquid-glass tint, progress and volume colours all
  // follow the album art colour.
  const artVars = artColor ? ({ "--wave": artColor, "--primary": artColor, "--link": artColor, "--art-color": artColor } as React.CSSProperties) : undefined;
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
      <span className={cn("font-semibold", lime && "rounded-full bg-tag px-1.5 py-px text-tag-foreground")}>
        {(song.genre && song.genre !== "Unknown" ? song.genre : "Music").toUpperCase()}
      </span>
    </p>
  );

  const volumeRow = <VolumeRow variant={def.volume} />;
  const controls = (
    <div className="mt-2 flex items-center justify-between px-1">
      <Toggle label="Shuffle" on={shuffle} onClick={toggleShuffle}>
        <Shuffle className="size-6" />
      </Toggle>
      <button type="button" aria-label="Previous song" onClick={prev} className={cn("press grid size-14 place-items-center shadow-lg", st.skip)}>
        <SkipBack className="size-7 fill-current" />
      </button>
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={toggle}
        className={cn("press grid size-[68px] place-items-center shadow-xl", st.play)}
      >
        {playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current" />}
      </button>
      <button type="button" aria-label="Next song" onClick={next} className={cn("press grid size-14 place-items-center shadow-lg", st.skip)}>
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

  const tile = def.actionStyle === "circle" ? "press flex flex-col items-center justify-center gap-1.5 text-[12px] font-semibold [&>svg]:glass [&>svg]:size-12 [&>svg]:rounded-full [&>svg]:p-3.5" : "press glass flex flex-col items-center justify-center gap-1 rounded-3xl px-1 py-2.5 text-[12px] font-semibold";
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


  const bgLayer = artBg && (
    <div aria-hidden className="pointer-events-none fixed inset-y-0 left-1/2 z-0 w-full max-w-[430px] -translate-x-1/2 overflow-hidden" style={{ background: artColor ?? (theme === "emerald" ? "#0b6b9a" : "#eaf4ff") }}>
      {song.coverUrl && <img src={song.coverUrl} alt="" className="size-full scale-150 object-cover opacity-90 blur-3xl saturate-200" />}
      <div className="absolute inset-0" style={{ background: theme === "emerald" ? `radial-gradient(120% 70% at 50% 28%, transparent 30%, ${artColor ?? "#0b6b9a"}99 78%, ${artColor ?? "#0b6b9a"} 100%)` : `radial-gradient(130% 65% at 50% 24%, transparent 25%, ${artColor ?? "#ffd51f"}66 72%, ${artColor ?? "#ffd51f"}b3 100%), linear-gradient(180deg, rgb(255 255 255/.28), transparent 45%, ${artColor ?? "#7ec3f2"}59 100%)` }} />
    </div>
  );
  const phonePill = (light: boolean) => (
    <button type="button" onClick={() => openSheet({ t: "output" })} className={cn("press glass flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold", light && "text-white")}>
      <Volume2 className="size-4" /> <span className="max-w-36 truncate">{outputName}</span>
    </button>
  );

  if (theme === "emerald") return (
    <div className="relative z-10 flex min-h-full touch-pan-x flex-col text-white" style={artVars} {...swipe}>{bgLayer}
      <div className="relative flex items-center justify-between gap-2">
        <IconBtn className="size-11 text-white" label="Back" onClick={() => void navigate({ to: "/" })}><ChevronLeft className="size-5" /></IconBtn>
        {phonePill(true)}
        <div className="flex items-center gap-1">
          <IconBtn className="size-10 text-white" label="Output" onClick={() => openSheet({ t: "output" })}><Share2 className="size-5" /></IconBtn>
          <button type="button" aria-label="Player menu" onClick={() => openSheet({ t: "playerMenu" })} className="press grid size-10 place-items-center"><MoreHorizontal className="size-6 rotate-90" /></button>
        </div>
      </div>
      <div data-artwork className="relative mt-3 w-full overflow-hidden rounded-[26px] shadow-2xl ring-1 ring-white/50" style={{ aspectRatio: "1.12", maxHeight: "34dvh" }}>
        <Cover song={song} big className="size-full" />
      </div>
      <div className="relative mt-3 flex items-start justify-between gap-3 text-left">
        <div className="min-w-0"><h1 className="truncate text-[27px] font-extrabold leading-tight">{song.title}</h1>
        <p className="truncate text-[13px] text-white/80">{song.artist} · {song.album}{song.genre && song.genre !== "Unknown" ? ` · ${song.genre}` : ""}</p></div>
        <button type="button" aria-label="Player menu" onClick={() => openSheet({ t: "playerMenu" })} className="press glass grid size-11 shrink-0 place-items-center rounded-full text-white"><MoreHorizontal className="size-5" /></button>
      </div>
      <ProgressSection songId={song.id} kind="slider" lime={false} light />
      <div className="relative mt-1 flex items-center justify-between gap-3">
        <button type="button" aria-label="Previous" onClick={prev} className="press glass grid size-[86px] place-items-center rounded-full text-white shadow-xl"><SkipBack className="size-8 fill-current" /></button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={toggle} className="press grid size-[92px] place-items-center rounded-[30%] bg-white text-slate-900 shadow-2xl" style={{ boxShadow: `0 20px 44px -10px ${artColor ?? "#0b6b9a"}cc, inset 0 2px 2px rgb(255 255 255/.9)` }}>{playing ? <Pause className="size-9 fill-current" /> : <Play className="size-9 fill-current" />}</button>
        <button type="button" aria-label="Next" onClick={next} className="press glass grid size-[86px] place-items-center rounded-full text-white shadow-xl"><SkipForward className="size-8 fill-current" /></button>
      </div>
      <div className="relative mt-3 flex items-center gap-2.5">
        <div className="glass flex min-w-0 flex-1 items-center gap-2 rounded-full px-3 py-1 text-white"><Volume1 className="size-4 shrink-0" /><VolumeRow variant="thin" /></div>
        <button type="button" aria-label="Shuffle" onClick={toggleShuffle} className={cn("press glass grid size-11 shrink-0 place-items-center rounded-full text-white", shuffle && "ring-2 ring-white")}><Shuffle className="size-5" /></button>
        <button type="button" aria-label="Repeat" onClick={cycleRepeat} className={cn("press glass grid size-11 shrink-0 place-items-center rounded-full text-white", repeat !== "off" && "ring-2 ring-white")}>{repeat === "one" ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}</button>
        <button type="button" aria-label="Favourite" onClick={() => toggleFav(song.id)} className="press glass grid size-11 shrink-0 place-items-center rounded-full text-white"><Heart className={cn("size-5", fav && "fill-current")} /></button>
      </div>
    </div>
  );

  if (theme === "universal") return (
    <div className={cn("relative z-10 flex min-h-full touch-pan-x flex-col", dark && "text-white")} style={artVars} {...swipe}>{bgLayer}
      <div className="relative flex items-center justify-between gap-2">
        <IconBtn className="size-12" label="Back" onClick={() => void navigate({ to: "/" })}><ChevronDown className="size-5" /></IconBtn>
        {phonePill(false)}
        <IconBtn className="size-12" label="Player menu" onClick={() => openSheet({ t: "playerMenu" })}><MoreHorizontal className="size-5" /></IconBtn>
      </div>
      <div data-artwork className="relative mt-2.5 w-full overflow-hidden rounded-[24px] shadow-2xl ring-2 ring-white/70" style={{ aspectRatio: "1.18", maxHeight: "33dvh" }}>
        <Cover song={song} big className="size-full" />
      </div>
      <div className="relative mt-3 flex items-start justify-between gap-3 text-left">
        <div className="min-w-0"><h1 className="truncate text-[27px] font-extrabold leading-tight text-[#16324f] dark:text-white">{song.title}</h1>
        <p className="truncate text-[13px] opacity-75">{song.artist} · {song.album}</p></div>
        <button type="button" aria-label="Favourite" onClick={() => toggleFav(song.id)} className="press glass grid size-12 shrink-0 place-items-center rounded-full"><Heart className={cn("size-6", fav && "fill-current text-rose-500")} /></button>
      </div>
      <ProgressSection songId={song.id} kind="slider" lime={false} trackVariant="pill" />
      <div className="relative mt-1 flex items-center justify-between px-0.5">
        <button type="button" aria-label="Shuffle" onClick={toggleShuffle} className={cn("press glass grid size-12 place-items-center rounded-full", shuffle && "ring-2 ring-sky-400")}><Shuffle className="size-5" /></button>
        <button type="button" aria-label="Previous" onClick={prev} className="press glass grid size-14 place-items-center rounded-full shadow-lg"><SkipBack className="size-6 fill-current" /></button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={toggle} className="press grid size-[72px] place-items-center rounded-full text-white shadow-2xl ring-2 ring-white/70" style={{ background: `linear-gradient(145deg, ${artColor ?? "#2f8fd0"}, rgb(255 255 255/.55) 130%)`, boxShadow: `0 18px 36px -10px ${artColor ?? "#2f8fd0"}aa, inset 0 2px 2px rgb(255 255 255/.8)` }}>{playing ? <Pause className="size-8 fill-current" /> : <Play className="size-8 fill-current" />}</button>
        <button type="button" aria-label="Next" onClick={next} className="press glass grid size-14 place-items-center rounded-full shadow-lg"><SkipForward className="size-6 fill-current" /></button>
        <button type="button" aria-label="Repeat" onClick={cycleRepeat} className={cn("press glass grid size-12 place-items-center rounded-full", repeat !== "off" && "ring-2 ring-amber-400")}>{repeat === "one" ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}</button>
      </div>
      <div className="relative"><VolumeRow variant="pill" /></div>
      <div className="relative mt-2 grid grid-cols-4 gap-2">{def.actions.map(action)}</div>
      <div className="relative mt-2 flex justify-center"><Link to="/lyrics" className="press glass flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"><Music className="size-3.5" /> Lyrics <ChevronRight className="size-3.5" /></Link></div>
    </div>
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

      <div data-artwork className={cn("relative grid flex-1 place-items-center py-2", (theme === "beige" || theme === "navy" || theme === "teal" || lime) && "pb-0 pt-1")}>
        {def.artwork === "fade" ? (
          /* Terracotta: wide artwork, clear at the top, bottom fading into the background */
          <div className="relative w-full" style={{ aspectRatio: "4 / 3", maxHeight: "31dvh" }}>
            <Cover
              song={song}
              big
              className="size-full rounded-t-[34px] [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"
            />
          </div>
        ) : def.artwork === "rectangle" ? (
          /* Navy Coral: wide rounded-rectangle artwork with a glass border */
          <div className="glass w-full rounded-[34px] p-2 shadow-2xl" style={{ aspectRatio: "4 / 3", maxHeight: "31dvh" }}>
            <Cover song={song} big className="size-full rounded-[27px] shadow-inner" />
          </div>
        ) : lime ? (
          /* Lime: circular artwork inside a clear liquid-glass ring */
          <div
            className="relative rounded-full p-[11px]"
            style={{
              width: "min(84vw, 37dvh, 350px)",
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
          <div className={cn("glass p-2.5 shadow-2xl", def.artwork === "circle" ? "rounded-full" : "rounded-[28px]")} style={def.artwork === "circle" ? { width: "min(74vw, 31dvh, 310px)", aspectRatio: "1" } : { width: "min(100%, 31dvh)", aspectRatio: "1" }}>
            <Cover song={song} big className={cn("size-full shadow-inner", def.artwork === "circle" ? "rounded-full" : "rounded-[22px]")} />
          </div>
        )}
      </div>

      <div className={cn("relative text-center", (theme === "beige" || theme === "navy" || theme === "teal" || lime) && "-mt-5")}>
        <h1 className="truncate px-12 text-[24px] font-extrabold leading-tight tracking-tight">{song.title}</h1>
        {meta}
        <div className="absolute right-0 top-1">{heart}</div>
        {pills.length > 0 && (
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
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

      {def.actions.length > 0 && <div className={cn("relative mt-2.5 grid grid-cols-4 gap-2", theme === "navy" && "mt-6", theme === "beige" && "mt-0.5")}>{def.actions.map(action)}</div>}

      {def.extra === "upnext" && (
        <Link to="/queue" className="press glass relative mt-2 flex items-center gap-3 rounded-3xl p-3">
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
        <Link to="/lyrics" className="press glass relative mx-10 mt-5 flex items-center gap-2.5 rounded-3xl px-3 py-2">
          <span className="glass grid size-9 shrink-0 place-items-center rounded-2xl text-link">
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
        <div className={cn("relative mt-2 flex justify-center", theme === "beige" && "mt-5", theme === "navy" && "mt-6")}>
          <Link to="/lyrics" className="press glass flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold">
            <Music className="size-3.5" /> Lyrics <ChevronRight className="size-3.5 text-link" />
          </Link>
        </div>
      )}
    </div>
  );
}
