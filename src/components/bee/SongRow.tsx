import { memo } from "react";
import { MoreHorizontal, Pause, Play } from "lucide-react";
import { fmt } from "@/lib/music/logic";
import { openSheet, playSongs, toggle, useBee } from "@/lib/music/store";
import type { Song } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { Cover } from "./Art";

export const PlayToggle = memo(function PlayToggle({
  song,
  context,
  className,
}: {
  song: Song;
  context: string[];
  className?: string;
}) {
  const active = useBee((s) => s.currentId === song.id);
  const playing = useBee((s) => s.isPlaying) && active;
  return (
    <button
      type="button"
      aria-label={playing ? `Pause ${song.title}` : `Play ${song.title}`}
      onClick={(e) => {
        e.stopPropagation();
        if (active) toggle();
        else playSongs(context, song.id);
      }}
      className={cn(
        "press grid size-8 shrink-0 place-items-center rounded-full",
        playing ? "bg-cta text-cta-foreground shadow" : "glass",
        className,
      )}
    >
      {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
    </button>
  );
});

export const SongRow = memo(function SongRow({
  song,
  context,
  sub,
  progress,
  large = false,
}: {
  song: Song;
  context: string[];
  sub?: string;
  progress?: number;
  large?: boolean;
}) {
  const theme = useBee((s) => s.theme);
  const active = useBee((s) => s.currentId === song.id);
  const plain = theme === "lime";
  const compact = theme === "terra";
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Play ${song.title}`}
      onClick={() => (active ? toggle() : playSongs(context, song.id))}
      onKeyDown={(e) => { if (e.key === "Enter") active ? toggle() : playSongs(context, song.id); }}
      className={cn("cursor-pointer [content-visibility:auto] [contain-intrinsic-size:auto_68px]",
        "flex items-center gap-2.5",
        plain ? "border-b border-border/70 py-2" : "glass mb-1.5 rounded-2xl p-1.5 pr-2",
        active && !plain && "ring-1 ring-wave/50",
      )}
    >
      <Cover
        song={song}
        className={cn(large ? "size-16 rounded-xl" : compact ? "size-9 rounded-lg" : "size-11 rounded-xl")}
      />
      <div className="min-w-0 flex-1">
        {large && (
          <div className="truncate text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
            {song.album}
          </div>
        )}
        <div className={cn("truncate font-semibold", large ? "text-sm" : "text-[13px]")}>{song.title}</div>
        <div className="truncate text-[11px] text-muted-foreground">
          {song.artist}
          {large && ` • ${fmt(song.duration)}`}
          {theme === "navy" && ` • ${song.album}`}
        </div>
        {!compact && !large && (
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span
              className={cn(
                theme === "teal" && "rounded-md bg-tag px-1.5 py-px font-medium text-tag-foreground",
              )}
            >
              {fmt(song.duration)}
            </span>
            <span className="truncate">• {sub ?? song.genre}</span>
          </div>
        )}
        {progress !== undefined && progress > 0 && (
          <div className="mt-1 h-0.5 w-2/3 rounded-full bg-wave-rest/50">
            <div className="h-full rounded-full bg-wave" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
      </div>
      {plain && (
        <span className="rounded-full bg-tag px-2 py-0.5 text-[10px] font-medium text-tag-foreground">
          {song.genre}
        </span>
      )}
      {compact && <span className="text-[11px] text-muted-foreground">{fmt(song.duration)}</span>}
      <PlayToggle song={song} context={context} />
      <button
        type="button"
        aria-label={`More options for ${song.title}`}
        onClick={(e) => { e.stopPropagation(); openSheet({ t: "song", id: song.id }); }}
        className="press grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground"
      >
        <MoreHorizontal className="size-4" />
      </button>
    </div>
  );
});
