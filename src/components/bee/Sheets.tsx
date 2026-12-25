import { useNavigate } from "@tanstack/react-router";
import {
  Check,
  Clock,
  Heart,
  Info,
  ListEnd,
  ListMusic,
  ListPlus,
  ListStart,
  Mic2,
  Moon,
  Palette,
  Plus,
  Settings,
  Share2,
  Bluetooth,
  Cable,
  Headphones,
  MonitorSpeaker,
  SlidersVertical,
  Usb,
  Volume2,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { shareSong } from "@/lib/music/actions";
import { getAudioOutputs, isNative, setAudioOutput, type AudioOutput } from "@/lib/music/native";
import { fmt } from "@/lib/music/logic";
import {
  addToPlaylist,
  removeFromPlaylist,
  addToQueue,
  createPlaylist,
  openSheet,
  playNext,
  removeSong,
  renamePlaylist,
  resetAll,
  setLyrics,
  setPlaylistSongs,
  setSleep,
  setSort,
  toggleFav,
  useBee,
  useSongMap,
  useSongs,
  type Sheet,
} from "@/lib/music/store";
import type { SortKey, SortState } from "@/lib/music/types";
import { cn } from "@/lib/utils";
import { Cover } from "./Art";

const close = () => openSheet(null);

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-foreground/40" onClick={close}>
      <div
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="no-scrollbar max-h-[82%] w-full overflow-y-auto rounded-t-3xl bg-card p-4 pb-6 text-card-foreground shadow-2xl"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="truncate text-sm font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={close} className="grid size-7 place-items-center rounded-full bg-muted">
            <X className="size-3.5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  onClick,
  danger = false,
  on = false,
}: {
  icon?: LucideIcon;
  label: string;
  onClick: () => void;
  danger?: boolean;
  on?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left text-[13px] font-medium hover:bg-accent",
        danger && "text-destructive",
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" />}
      <span className="flex-1">{label}</span>
      {on && <Check className="size-4 text-link" />}
    </button>
  );
}

const primaryBtn =
  "press mt-3 w-full rounded-full bg-cta py-2.5 text-xs font-semibold text-cta-foreground";

function SongSheet({ id }: { id: string }) {
  const song = useSongMap().get(id);
  const fav = useBee((s) => s.favourites.includes(id));
  if (!song) return null;
  const act = (f: () => void) => () => {
    close();
    f();
  };
  return (
    <Frame title={song.title}>
      <Row icon={ListStart} label="Play next" onClick={act(() => playNext(id))} />
      <Row icon={ListEnd} label="Add to queue" onClick={act(() => addToQueue([id]))} />
      <Row icon={ListPlus} label="Add to playlist" onClick={() => openSheet({ t: "addTo", id })} />
      <Row
        icon={Heart}
        label={fav ? "Remove from Favourites" : "Add to Favourites"}
        onClick={act(() => toggleFav(id))}
      />
      <Row icon={Mic2} label="Edit lyrics" onClick={() => openSheet({ t: "lyricsEdit", id })} />
      <Row icon={Info} label="Song info" onClick={() => openSheet({ t: "info", id })} />
      <Row icon={Trash2} label="Remove from library" danger onClick={act(() => void removeSong(id))} />
    </Frame>
  );
}

function AddToSheet({ id }: { id: string }) {
  const playlists = useBee((s) => s.playlists);
  return (
    <Frame title="Add to playlist">
      {playlists.map((p) => (
        <Row
          key={p.id}
          icon={ListMusic}
          label={`${p.name} (${p.songIds.length})`}
          on={p.songIds.includes(id)}
          onClick={() => {
            if (p.songIds.includes(id)) { removeFromPlaylist(p.id, id); toast.success(`Removed from ${p.name}`); }
            else { addToPlaylist(p.id, id); toast.success(`Added to ${p.name}`); }
            close();
          }}
        />
      ))}
      <Row icon={Plus} label="New playlist" onClick={() => openSheet({ t: "plName", songId: id })} />
    </Frame>
  );
}

function NameSheet({ id, songId }: { id?: string; songId?: string }) {
  const existing = useBee((s) => s.playlists.find((p) => p.id === id));
  const [name, setName] = useState(existing?.name ?? "");
  const save = () => {
    const n = name.trim();
    if (!n) return;
    if (id) renamePlaylist(id, n);
    else createPlaylist(n, songId ? [songId] : []);
    toast.success(id ? "Playlist renamed" : `Playlist "${n}" created`);
    close();
  };
  return (
    <Frame title={id ? "Rename playlist" : "New playlist"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="Playlist name"
          placeholder="Playlist name"
          maxLength={60}
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-hidden focus:border-ring"
        />
        <button type="submit" className={primaryBtn}>
          Save
        </button>
      </form>
    </Frame>
  );
}

function PickSheet({ id }: { id: string }) {
  const songs = useSongs();
  const pl = useBee((s) => s.playlists.find((p) => p.id === id));
  const [sel, setSel] = useState<string[]>(pl?.songIds ?? []);
  const [shown, setShown] = useState(120);
  if (!pl) return null;
  return (
    <Frame title={`Songs in ${pl.name}`}>
      {songs.slice(0, shown).map((s) => {
        const on = sel.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => setSel(on ? sel.filter((x) => x !== s.id) : [...sel, s.id])}
            className="flex w-full items-center gap-2.5 rounded-xl px-1 py-1.5 text-left hover:bg-accent"
          >
            <Cover song={s} className="size-8 rounded-lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{s.title}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{s.artist}</span>
            </span>
            <span className={cn("grid size-5 place-items-center rounded-md border", on && "border-transparent bg-cta text-cta-foreground")}>
              {on && <Check className="size-3.5" />}
            </span>
          </button>
        );
      })}
      {shown < songs.length && <button type="button" className={primaryBtn} onClick={() => setShown((n) => n + 200)}>Show more songs</button>}
      <button
        type="button"
        className={primaryBtn}
        onClick={() => {
          setPlaylistSongs(id, sel);
          toast.success("Playlist updated");
          close();
        }}
      >
        Save {sel.length} songs
      </button>
    </Frame>
  );
}

function LyricsEditSheet({ id }: { id: string }) {
  const song = useSongMap().get(id);
  const saved = useBee((s) => s.lyrics[id] ?? "");
  const [text, setText] = useState(saved);
  return (
    <Frame title={`Lyrics — ${song?.title ?? ""}`}>
      <LyricsEditor value={text} onChange={setText} />
      <button
        type="button"
        className={primaryBtn}
        onClick={() => {
          setLyrics(id, text);
          toast.success("Lyrics saved");
          close();
        }}
      >
        Save lyrics
      </button>
    </Frame>
  );
}

export function LyricsEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Lyrics"
        rows={9}
        placeholder={"Paste lyrics here…\n\nFor timed lyrics, start lines with [mm:ss]\n[00:12] First line"}
        className="w-full rounded-xl border border-border bg-background p-3 text-[13px] outline-hidden focus:border-ring"
      />
      <p className="mt-1 text-[10px] text-muted-foreground">
        Lines that start with a time like [01:05] are highlighted as the song plays.
      </p>
    </>
  );
}

function InfoSheet({ id }: { id: string }) {
  const song = useSongMap().get(id);
  const plays = useBee((s) => s.playCounts[id] ?? 0);
  if (!song) return null;
  const rows: [string, string][] = [
    ["Title", song.title],
    ["Artist", song.artist],
    ["Album", song.album],
    ["Genre", song.genre],
    ["Length", fmt(song.duration)],
    ["Plays", String(plays)],
    ["Source", song.uri ? "This device" : song.sample ? "Sample" : "Imported"],
  ];
  return (
    <Frame title="Song info">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="truncate font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </Frame>
  );
}

function SleepSheet() {
  const endsAt = useBee((s) => s.sleepEndsAt);
  const atEnd = useBee((s) => s.sleepEnd);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const pick = (v: number | "end" | null) => () => {
    setSleep(v);
    close();
  };
  return (
    <Frame title="Sleep timer">
      <p className="mb-1 px-2 text-[11px] text-muted-foreground">
        {endsAt
          ? `Music stops in ${fmt(Math.max(0, (endsAt - now) / 1000))}`
          : atEnd
            ? "Music stops at the end of this song"
            : "Timer is off"}
      </p>
      {[5, 10, 15, 30, 60].map((m) => (
        <Row key={m} icon={Clock} label={`${m} minutes`} onClick={pick(m)} />
      ))}
      <Row icon={Moon} label="End of song" on={atEnd} onClick={pick("end")} />
      {(endsAt || atEnd) && <Row icon={X} label="Turn off timer" danger onClick={pick(null)} />}
    </Frame>
  );
}

function NotesSheet() {
  const notes = useBee((s) => s.notes);
  useEffect(() => {
    useBee.setState({ unread: 0 });
  }, []);
  return (
    <Frame title="Notifications">
      {notes.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No notifications yet.</p>
      ) : (
        <>
          {notes.map((n) => (
            <div key={n.id} className="border-b border-border py-2 text-[13px] last:border-0">
              {n.text}
              <div className="text-[10px] text-muted-foreground">{new Date(n.at).toLocaleString()}</div>
            </div>
          ))}
          <Row icon={Trash2} label="Clear notifications" onClick={() => useBee.setState({ notes: [] })} />
        </>
      )}
    </Frame>
  );
}

const SORTS: [SortKey, string][] = [
  ["added", "Date added"],
  ["title", "Title"],
  ["artist", "Artist"],
  ["duration", "Length"],
  ["plays", "Most played"],
];
const ONLY: [SortState["only"], string][] = [
  ["all", "All songs"],
  ["fav", "Favourites only"],
];

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-medium",
        on ? "border-transparent bg-primary text-primary-foreground" : "border-border",
      )}
    >
      {label}
    </button>
  );
}

function FilterSheet() {
  const sort = useBee((s) => s.sort);
  const label = "mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground";
  return (
    <Frame title="Sort & filter">
      <p className={label}>Sort by</p>
      <div className="flex flex-wrap gap-1.5">
        {SORTS.map(([k, l]) => (
          <Chip key={k} label={l} on={sort.key === k} onClick={() => setSort({ key: k, desc: k === "plays" })} />
        ))}
      </div>
      <p className={label}>Order</p>
      <div className="flex gap-1.5">
        <Chip label="Ascending" on={!sort.desc} onClick={() => setSort({ desc: false })} />
        <Chip label="Descending" on={sort.desc} onClick={() => setSort({ desc: true })} />
      </div>
      <p className={label}>Show</p>
      <div className="flex flex-wrap gap-1.5">
        {ONLY.map(([k, l]) => (
          <Chip key={k} label={l} on={sort.only === k} onClick={() => setSort({ only: k })} />
        ))}
      </div>
      <button type="button" className={primaryBtn} onClick={close}>
        Done
      </button>
    </Frame>
  );
}

function PlayerMenu() {
  const id = useBee((s) => s.currentId);
  const song = useSongMap().get(id ?? "");
  const navigate = useNavigate();
  if (!id || !song) return <Frame title="Player">{<p className="text-xs">Nothing is playing yet.</p>}</Frame>;
  const go = (to: "/equalizer" | "/lyrics" | "/queue" | "/settings", hash?: string) => () => {
    close();
    requestAnimationFrame(() => {
      void navigate(hash ? { to, hash } : { to }).catch(() => {
        window.location.hash = hash ?? "";
        window.location.pathname = to;
      });
    });
  };
  return (
    <Frame title={song.title}>
      <Row icon={Palette} label="Theme" onClick={go("/settings", "theme")} />
      <Row icon={Settings} label="Settings" onClick={go("/settings")} />
      <Row icon={ListPlus} label="Add to playlist" onClick={() => openSheet({ t: "addTo", id })} />
      <Row icon={Share2} label="Share" onClick={() => (close(), void shareSong(song))} />
      <Row icon={Moon} label="Sleep timer" onClick={() => openSheet({ t: "sleep" })} />
      <Row icon={Info} label="Song info" onClick={() => openSheet({ t: "info", id })} />
      <Row icon={SlidersVertical} label="Equalizer" onClick={go("/equalizer")} />
      <Row icon={Mic2} label="Lyrics" onClick={go("/lyrics")} />
      <Row icon={ListMusic} label="Queue" onClick={go("/queue")} />
    </Frame>
  );
}


function OutputSheet() {
  const [outs, setOuts] = useState<AudioOutput[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const load = () =>
    getAudioOutputs().then(setOuts).catch(() => setOuts([]));
  useEffect(() => { void load(); const iv = setInterval(() => void load(), 3000); return () => clearInterval(iv); }, []);
  const pick = async (o: AudioOutput) => {
    if (!isNative()) { setNote("Output switching works in the Android app."); return; }
    setBusy(o.id);
    try {
      const r = await setAudioOutput(o.id);
      setNote(r.ok
        ? `Switched to ${r.name}. If music still comes from the old output, Android is keeping media on the system route — check phone sound/Bluetooth settings.`
        : "Android did not allow switching to that output. Try phone sound/Bluetooth settings.");
      await load();
    } catch {
      setNote("That output is no longer connected.");
      await load();
    } finally { setBusy(null); }
  };
  const icon = (type: string) =>
    type === "bluetooth" ? <Bluetooth className="size-5" />
    : type === "wired" ? <Headphones className="size-5" />
    : type === "usb" ? <Usb className="size-5" />
    : type === "hdmi" || type === "dock" ? <MonitorSpeaker className="size-5" />
    : type === "earpiece" ? <Cable className="size-5" />
    : <Volume2 className="size-5" />;
  return (
    <Frame title="Audio output">
      {outs === null ? (
        <p className="py-3 text-[13px] text-muted-foreground">Looking for outputs…</p>
      ) : outs.length === 0 ? (
        <p className="py-3 text-[13px]">No outputs found. Connect Bluetooth or headphones and reopen.</p>
      ) : (
        <div className="flex flex-col gap-1">
          {outs.map((o) => (
            <button key={o.id} type="button" disabled={busy !== null} onClick={() => void pick(o)}
              className="press flex items-center gap-3 rounded-2xl px-3 py-3 text-left">
              <span className="text-link">{icon(o.type)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{o.name}</span>
                <span className="block text-[11px] capitalize text-muted-foreground">{o.type}</span>
              </span>
              {busy === o.id ? <span className="text-[11px]">Switching…</span>
                : o.active ? <Check className="size-5 text-link" /> : null}
            </button>
          ))}
        </div>
      )}
      {note && <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{note}</p>}
    </Frame>
  );
}

function Body({ sheet }: { sheet: Sheet }) {
  switch (sheet.t) {
    case "song":
      return <SongSheet id={sheet.id} />;
    case "addTo":
      return <AddToSheet id={sheet.id} />;
    case "info":
      return <InfoSheet id={sheet.id} />;
    case "lyricsEdit":
      return <LyricsEditSheet id={sheet.id} />;
    case "plName":
      return (
        <NameSheet
          {...(sheet.id ? { id: sheet.id } : {})}
          {...(sheet.songId ? { songId: sheet.songId } : {})}
        />
      );
    case "pickSongs":
      return <PickSheet id={sheet.id} />;
    case "msg":
      return (
        <Frame title={sheet.title}>
          <p className="text-[13px] leading-relaxed">{sheet.text}</p>
        </Frame>
      );
    case "sleep":
      return <SleepSheet />;
    case "notes":
      return <NotesSheet />;
    case "filter":
      return <FilterSheet />;
    case "playerMenu":
      return <PlayerMenu />;
    case "output":
      return <OutputSheet />;
    case "about":
      return (
        <Frame title="About LoveBee">
          <p className="text-[13px] leading-relaxed">
            LoveBee is an offline music player. It scans songs already on this phone; playlists, favourites and settings stay on this device — nothing is uploaded and there is no account.
          </p>
        </Frame>
      );
    case "reset":
      return (
        <Frame title="Reset app data?">
          <p className="text-[13px] leading-relaxed">
            This deletes every song you added, plus all playlists, favourites, history, lyrics and
            settings. It cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => void resetAll()}
            className="press mt-3 w-full rounded-full bg-destructive py-2.5 text-xs font-semibold text-destructive-foreground"
          >
            Delete everything
          </button>
          <button type="button" onClick={close} className="mt-1.5 w-full rounded-full py-2.5 text-xs font-semibold">
            Cancel
          </button>
        </Frame>
      );
  }
}

export function Sheets() {
  const sheet = useBee((s) => s.sheet);
  if (!sheet) return null;
  const key = `${sheet.t}:${"id" in sheet ? (sheet.id ?? "") : ""}`;
  return <Body key={key} sheet={sheet} />;
}
