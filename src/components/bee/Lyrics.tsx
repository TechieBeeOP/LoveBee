import { Pencil } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { pickFiles } from "@/lib/music/actions";
import { activeLine, parseLyrics } from "@/lib/music/logic";
import { seekTo, setLyrics, useBee, useClock, useCurrent } from "@/lib/music/store";
import { cn } from "@/lib/utils";
import { Cover } from "./Art";
import { Empty, PageHeader } from "./Common";
import { IconBtn } from "./Controls";
import { LyricsEditor } from "./Sheets";

export function Lyrics() {
  const song = useCurrent();
  const saved = useBee((s) => (song ? (s.lyrics[song.id] ?? "") : ""));
  const time = useClock((s) => s.time);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const parsed = useMemo(() => parseLyrics(saved), [saved]);
  const active = parsed.timed ? activeLine(parsed.lines, time) : -1;
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setEditing(false);
  }, [song?.id]);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [active]);

  if (!song)
    return (
      <div>
        <PageHeader title="Lyrics" />
        <Empty>
          Nothing is playing.{" "}
          <button type="button" className="font-semibold text-link" onClick={pickFiles}>
            Add songs
          </button>
        </Empty>
      </div>
    );

  const showEditor = editing || !saved;
  return (
    <div>
      <PageHeader title="Lyrics" sub={parsed.timed ? "Timed lyrics" : "Plain lyrics"}>
        {saved && !editing && (
          <IconBtn
            label="Edit lyrics"
            onClick={() => {
              setDraft(saved);
              setEditing(true);
            }}
          >
            <Pencil className="size-4" />
          </IconBtn>
        )}
      </PageHeader>
      <div className="glass flex items-center gap-3 rounded-2xl p-2">
        <Cover song={song} className="size-14 rounded-xl" />
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{song.title}</div>
          <div className="truncate text-[11px] text-muted-foreground">
            {song.artist} • {song.album}
          </div>
        </div>
      </div>

      {showEditor ? (
        <div className="glass mt-3 rounded-2xl p-3">
          <h2 className="mb-2 text-xs font-bold">{saved ? "Edit lyrics" : "Add lyrics"}</h2>
          <LyricsEditor value={editing ? draft : draft || saved} onChange={(v) => (setDraft(v), setEditing(true))} />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setLyrics(song.id, draft);
                setEditing(false);
                setDraft("");
                toast.success(draft.trim() ? "Lyrics saved" : "Lyrics removed");
              }}
              className="press flex-1 rounded-full bg-cta py-2 text-xs font-semibold text-cta-foreground"
            >
              Save lyrics
            </button>
            {saved && (
              <button type="button" onClick={() => setEditing(false)} className="press glass flex-1 rounded-full py-2 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-1 pb-6">
          {parsed.lines.map((l, i) => (
            <button
              key={i}
              type="button"
              ref={i === active ? activeRef : undefined}
              aria-current={i === active ? "true" : undefined}
              disabled={l.t === null}
              onClick={() => l.t !== null && seekTo(l.t)}
              className={cn(
                "block w-full rounded-xl px-2 py-1.5 text-left text-sm transition-all",
                i === active ? "bg-nav-active font-bold text-link" : "text-foreground/65",
              )}
            >
              {l.text || "♪"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
