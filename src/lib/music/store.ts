import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";
import { dbAll, dbAudio, dbDelete, dbDrop, dbPut, type MetaRec } from "./db";
import { nextIndex, shuffleKeepFirst } from "./logic";
import { SAMPLES, SAMPLE_LYRICS, sampleBlob } from "./samples";
import type { EqState, Playlist, Repeat, Song, SortState, ThemeId } from "./types";
import { applySystemBars, nativeUrl, scanNativeSongs } from "./native";

export const EQ_BANDS = [60, 150, 400, 1000, 2400, 6000, 12000, 16000];
export const EQ_LABELS = ["60Hz", "150Hz", "400Hz", "1kHz", "2.4kHz", "6kHz", "12kHz", "16kHz"];
export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0],
  Pop: [-1, 2, 4, 4, 2, 0, -1, -1],
  Rock: [5, 3, -1, -2, 1, 3, 5, 5],
  Jazz: [3, 2, 0, 2, -1, 1, 3, 4],
  Classical: [4, 3, 0, 0, -1, 2, 3, 4],
  "Bass Boost": [8, 6, 3, 0, 0, 0, 0, 0],
  Vocal: [-3, -2, 1, 4, 5, 3, 0, -1],
};
const STORAGE_KEY = "beemusic-state";

export type Sheet =
  | { t: "song"; id: string }
  | { t: "addTo"; id: string }
  | { t: "info"; id: string }
  | { t: "lyricsEdit"; id: string }
  | { t: "plName"; id?: string; songId?: string }
  | { t: "pickSongs"; id: string }
  | { t: "msg"; title: string; text: string }
  | { t: "sleep" | "output" | "notes" | "filter" | "about" | "playerMenu" | "reset" };
export type Note = { id: string; text: string; at: number };

type Persisted = {
  theme: ThemeId;
  dark: boolean;
  volume: number;
  favourites: string[];
  playCounts: Record<string, number>;
  history: { id: string; at: number }[];
  playlists: Playlist[];
  lyrics: Record<string, string>;
  eq: EqState;
  shuffle: boolean;
  repeat: Repeat;
  sort: SortState;
  hiddenSamples: string[];
  lastSongId: string | null;
  positions: Record<string, number>;
  notes: Note[];
  unread: number;
};
type Runtime = {
  ready: boolean;
  userSongs: Song[];
  currentId: string | null;
  queue: string[];
  baseQueue: string[];
  qi: number;
  isPlaying: boolean;
  sleepEndsAt: number | null;
  sleepEnd: boolean;
  sheet: Sheet | null;
  search: string;
};
type State = Persisted & Runtime;

const defaults: Persisted = {
  theme: "teal",
  dark: false,
  volume: 0.7,
  favourites: [],
  playCounts: {},
  history: [],
  playlists: [
    { id: "p1", name: "Golden Hour Vibes", songIds: SAMPLES.map((s) => s.id), createdAt: 1 },
    { id: "p2", name: "Top Hits", songIds: ["s2", "s3", "s6"], createdAt: 2 },
    { id: "p3", name: "Chill & Relax", songIds: ["s1", "s4", "s5"], createdAt: 3 },
  ],
  lyrics: { s1: SAMPLE_LYRICS },
  eq: { on: true, gains: [0, 0, 0, 0, 0, 0, 0, 0], bass: 0, virt: 0, preset: "Flat" },
  shuffle: false,
  repeat: "off",
  sort: { key: "added", desc: false, only: "all" },
  hiddenSamples: [],
  lastSongId: null,
  positions: {},
  notes: [],
  unread: 0,
};

export const useBee = create<State>()(
  persist(
    (): State => ({
      ...defaults,
      ready: false,
      userSongs: [],
      currentId: null,
      queue: [],
      baseQueue: [],
      qi: 0,
      isPlaying: false,
      sleepEndsAt: null,
      sleepEnd: false,
      sheet: null,
      search: "",
    }),
    {
      name: STORAGE_KEY,
      skipHydration: true,
      partialize: (s): Persisted => ({
        theme: s.theme,
        dark: s.dark,
        volume: s.volume,
        favourites: s.favourites,
        playCounts: s.playCounts,
        history: s.history,
        playlists: s.playlists,
        lyrics: s.lyrics,
        eq: s.eq,
        shuffle: s.shuffle,
        repeat: s.repeat,
        sort: s.sort,
        hiddenSamples: s.hiddenSamples,
        lastSongId: s.lastSongId,
        positions: s.positions,
        notes: s.notes,
        unread: s.unread,
      }),
    },
  ),
);
export const useClock = create<{ time: number; duration: number }>()(() => ({
  time: 0,
  duration: 0,
}));

const get = useBee.getState;
const set = useBee.setState;

/* ---------- library ---------- */
export function allSongs(s: Pick<State, "userSongs" | "hiddenSamples"> = get()): Song[] {
  return [...SAMPLES.filter((x) => !s.hiddenSamples.includes(x.id)), ...s.userSongs];
}
export function useSongs(): Song[] {
  const userSongs = useBee((s) => s.userSongs);
  const hiddenSamples = useBee((s) => s.hiddenSamples);
  return useMemo(() => allSongs({ userSongs, hiddenSamples }), [userSongs, hiddenSamples]);
}
export function useSongMap(): Map<string, Song> {
  const songs = useSongs();
  return useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);
}
export function useCurrent(): Song | undefined {
  const id = useBee((s) => s.currentId);
  const map = useSongMap();
  return id ? map.get(id) : undefined;
}
const findSong = (id: string | null) => (id ? allSongs().find((s) => s.id === id) : undefined);

/* ---------- audio engine ---------- */
let audio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let filters: BiquadFilterNode[] = [];
let bassNode: BiquadFilterNode | null = null;
let wet: GainNode | null = null;
const urls = new Map<string, string>();
let loadToken = 0;

function el(): HTMLAudioElement {
  if (audio) return audio;
  const a = new Audio();
  a.preload = "auto";
  a.volume = get().volume;
  a.addEventListener("timeupdate", () => useClock.setState({ time: a.currentTime }));
  a.addEventListener("durationchange", () => {
    if (Number.isFinite(a.duration)) useClock.setState({ duration: a.duration });
  });
  a.addEventListener("play", () => set({ isPlaying: true }));
  a.addEventListener("pause", () => {
    set({ isPlaying: false });
    savePosition();
  });
  a.addEventListener("ended", onEnded);
  a.addEventListener("error", () => {
    if (a.getAttribute("src")) toast.error("This song could not be played.");
  });
  audio = a;
  return a;
}

function graph() {
  if (ctx) return;
  try {
    const c = new AudioContext();
    let node: AudioNode = c.createMediaElementSource(el());
    filters = EQ_BANDS.map((f, i) => {
      const b = c.createBiquadFilter();
      b.type = i === 0 ? "lowshelf" : i === EQ_BANDS.length - 1 ? "highshelf" : "peaking";
      b.frequency.value = f;
      b.Q.value = 1.1;
      node.connect(b);
      node = b;
      return b;
    });
    const bass = c.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = 90;
    node.connect(bass);
    bass.connect(c.destination);
    // Virtualizer: delayed, cross-fed copy of each channel widens the stereo image.
    const split = c.createChannelSplitter(2);
    const merge = c.createChannelMerger(2);
    const dl = c.createDelay(0.05);
    const dr = c.createDelay(0.05);
    dl.delayTime.value = 0.012;
    dr.delayTime.value = 0.019;
    const w = c.createGain();
    bass.connect(split);
    split.connect(dl, 0);
    split.connect(dr, 1);
    dl.connect(merge, 0, 1);
    dr.connect(merge, 0, 0);
    merge.connect(w);
    w.connect(c.destination);
    bassNode = bass;
    wet = w;
    ctx = c;
    applyEq();
  } catch {
    ctx = null;
  }
}

function applyEq() {
  const { eq } = get();
  filters.forEach((f, i) => {
    f.gain.value = eq.on ? (eq.gains[i] ?? 0) : 0;
  });
  if (bassNode) bassNode.gain.value = eq.on ? (eq.bass / 100) * 12 : 0;
  if (wet) wet.gain.value = eq.on ? (eq.virt / 100) * 0.6 : 0;
}

async function urlFor(id: string): Promise<string | null> {
  const hit = urls.get(id);
  if (hit) return hit;
  const song = findSong(id);
  if (!song) return null;
  if (song.uri) { const u = nativeUrl(song.uri); urls.set(id, u); return u; }
  const blob = song.sample ? sampleBlob(id) : await dbAudio(id);
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urls.set(id, u);
  return u;
}

function savePosition() {
  const { currentId, positions } = get();
  if (!audio || !currentId || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  const frac = audio.ended ? 0 : audio.currentTime / audio.duration;
  set({ positions: { ...positions, [currentId]: frac } });
}

function countPlay(id: string) {
  const s = get();
  set({
    playCounts: { ...s.playCounts, [id]: (s.playCounts[id] ?? 0) + 1 },
    history: [{ id, at: Date.now() }, ...s.history.filter((h) => h.id !== id)].slice(0, 200),
  });
}

async function playEl() {
  graph();
  if (ctx?.state === "suspended") await ctx.resume().catch(() => undefined);
  try {
    await el().play();
  } catch {
    /* play() rejects when interrupted by a new load; the next load handles it */
  }
}

async function load(id: string, autoplay: boolean) {
  const token = ++loadToken;
  const a = el();
  savePosition();
  set({ currentId: id, lastSongId: id });
  useClock.setState({ time: 0, duration: findSong(id)?.duration ?? 0 });
  const url = await urlFor(id);
  if (token !== loadToken) return;
  if (!url) {
    toast.error("This song's file is missing from the library.");
    return;
  }
  a.src = url;
  updateMediaSession();
  if (autoplay) {
    countPlay(id);
    await playEl();
  }
}

function onEnded() {
  const s = get();
  if (s.sleepEnd) {
    set({ sleepEnd: false });
    note("Sleep timer stopped playback at the end of the song.");
    return;
  }
  const n = nextIndex(s.queue.length, s.qi, s.repeat);
  const id = n === null ? undefined : s.queue[n];
  if (n === null || !id) return;
  set({ qi: n });
  void load(id, true);
}

function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const song = findSong(get().currentId);
  if (!song) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: song.artist,
    album: song.album,
  });
  navigator.mediaSession.setActionHandler("play", () => toggle());
  navigator.mediaSession.setActionHandler("pause", () => toggle());
  navigator.mediaSession.setActionHandler("nexttrack", () => next());
  navigator.mediaSession.setActionHandler("previoustrack", () => prev());
}

/* ---------- playback actions ---------- */
export function playSongs(ids: string[], startId?: string) {
  if (!ids.length) {
    toast("No songs to play yet.");
    return;
  }
  const { shuffle } = get();
  const start =
    startId ?? (shuffle ? ids[Math.floor(Math.random() * ids.length)] : ids[0]) ?? ids[0];
  if (!start) return;
  const queue = shuffle ? shuffleKeepFirst(ids, start) : ids;
  set({ baseQueue: ids, queue, qi: Math.max(0, queue.indexOf(start)) });
  void load(start, true);
}
export function shuffleAll(ids: string[]) {
  set({ shuffle: true });
  playSongs(ids);
}
export function toggle() {
  const s = get();
  if (!s.currentId) {
    playSongs(allSongs().map((x) => x.id));
    return;
  }
  const a = el();
  if (!a.getAttribute("src")) void load(s.currentId, true);
  else if (a.paused) void playEl();
  else a.pause();
}
export function jumpTo(i: number) {
  const id = get().queue[i];
  if (!id) return;
  set({ qi: i });
  void load(id, true);
}
export function next() {
  const s = get();
  if (!s.queue.length) return;
  jumpTo(s.qi + 1 < s.queue.length ? s.qi + 1 : 0);
}
export function prev() {
  const s = get();
  if (audio && audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  if (!s.queue.length) return;
  jumpTo(s.qi > 0 ? s.qi - 1 : s.queue.length - 1);
}
export function seek(frac: number) {
  const a = el();
  const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 0;
  if (!d) return;
  a.currentTime = Math.min(d - 0.05, Math.max(0, frac * d));
  useClock.setState({ time: a.currentTime });
}
export function seekTo(sec: number) {
  const d = useClock.getState().duration;
  if (d > 0) seek(sec / d);
}
export function setVolume(v: number) {
  set({ volume: v });
  if (audio) audio.volume = v;
}
export function toggleShuffle() {
  const s = get();
  const head = s.queue.slice(0, s.qi + 1);
  const rest = s.queue.slice(s.qi + 1);
  if (!s.shuffle) {
    set({ shuffle: true, queue: [...head, ...shuffleKeepFirst(rest, "")] });
  } else {
    const pos = (id: string) => {
      const i = s.baseQueue.indexOf(id);
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    set({ shuffle: false, queue: [...head, ...[...rest].sort((a, b) => pos(a) - pos(b))] });
  }
}
export function cycleRepeat() {
  const order: Repeat[] = ["off", "all", "one"];
  set({ repeat: order[(order.indexOf(get().repeat) + 1) % 3] ?? "off" });
}

/* ---------- queue ---------- */
export function playNext(id: string) {
  const s = get();
  if (!s.currentId) return playSongs([id]);
  const q = [...s.queue];
  q.splice(s.qi + 1, 0, id);
  set({ queue: q, baseQueue: [...s.baseQueue, id] });
  toast("Playing next");
}
export function addToQueue(ids: string[]) {
  const s = get();
  if (!s.currentId) return playSongs(ids);
  set({ queue: [...s.queue, ...ids], baseQueue: [...s.baseQueue, ...ids] });
  toast(ids.length > 1 ? `${ids.length} songs added to queue` : "Added to queue");
}
export function moveQueue(i: number, dir: -1 | 1) {
  const s = get();
  const j = i + dir;
  const a = s.queue[i];
  const b = s.queue[j];
  if (a === undefined || b === undefined) return;
  const q = [...s.queue];
  q[i] = b;
  q[j] = a;
  set({ queue: q, qi: s.qi === i ? j : s.qi === j ? i : s.qi });
}
export function removeFromQueue(i: number) {
  const s = get();
  if (i === s.qi) return;
  set({ queue: s.queue.filter((_, k) => k !== i), qi: i < s.qi ? s.qi - 1 : s.qi });
}
export function clearUpcoming() {
  const s = get();
  set({ queue: s.queue.slice(0, s.qi + 1) });
}

/* ---------- favourites, playlists, lyrics ---------- */
export function toggleFav(id: string) {
  const f = get().favourites;
  const on = f.includes(id);
  set({ favourites: on ? f.filter((x) => x !== id) : [id, ...f] });
  toast(on ? "Removed from Favourites" : "Added to Favourites");
}
export function addFavs(ids: string[]) {
  const f = get().favourites;
  set({ favourites: [...ids.filter((x) => !f.includes(x)), ...f] });
  toast("Added to Favourites");
}
export function createPlaylist(name: string, songIds: string[] = []): string {
  const id = `p${Date.now()}`;
  set({ playlists: [...get().playlists, { id, name, songIds, createdAt: Date.now() }] });
  return id;
}
const mapPl = (id: string, f: (p: Playlist) => Playlist) =>
  set({ playlists: get().playlists.map((p) => (p.id === id ? f(p) : p)) });
export const renamePlaylist = (id: string, name: string) => mapPl(id, (p) => ({ ...p, name }));
export const deletePlaylist = (id: string) =>
  set({ playlists: get().playlists.filter((p) => p.id !== id) });
export function addToPlaylist(id: string, songId: string) {
  mapPl(id, (p) => (p.songIds.includes(songId) ? p : { ...p, songIds: [...p.songIds, songId] }));
}
export const removeFromPlaylist = (id: string, songId: string) =>
  mapPl(id, (p) => ({ ...p, songIds: p.songIds.filter((x) => x !== songId) }));
export const setPlaylistSongs = (id: string, songIds: string[]) =>
  mapPl(id, (p) => ({ ...p, songIds }));
export function setLyrics(id: string, text: string) {
  const l = { ...get().lyrics };
  if (text.trim()) l[id] = text;
  else delete l[id];
  set({ lyrics: l });
}

/* ---------- equalizer, sleep, theme ---------- */
export function setEq(patch: Partial<EqState>) {
  set({ eq: { ...get().eq, ...patch } });
  applyEq();
}
export function setSleep(v: number | "end" | null) {
  if (v === null) set({ sleepEndsAt: null, sleepEnd: false });
  else if (v === "end") set({ sleepEndsAt: null, sleepEnd: true });
  else set({ sleepEndsAt: Date.now() + v * 60000, sleepEnd: false });
  toast(
    v === null
      ? "Sleep timer off"
      : v === "end"
        ? "Music will stop at the end of this song"
        : `Music will stop in ${v} minutes`,
  );
}
export function tickSleep() {
  const s = get();
  if (s.sleepEndsAt && Date.now() >= s.sleepEndsAt) {
    audio?.pause();
    set({ sleepEndsAt: null });
    note("Sleep timer stopped playback.");
    toast("Sleep timer finished — playback stopped");
  }
}
export function applyTheme() {
  const { theme, dark } = get();
  document.documentElement.dataset["theme"] = theme;
  document.documentElement.classList.toggle("dark", dark);
  void applySystemBars(dark);
}
export function setTheme(theme: ThemeId) {
  set({ theme });
  applyTheme();
}
export function setDark(dark: boolean) {
  set({ dark });
  applyTheme();
}

/* ---------- notifications & sheets ---------- */
export function note(text: string) {
  const s = get();
  set({
    notes: [{ id: `${Date.now()}${Math.random()}`, text, at: Date.now() }, ...s.notes].slice(0, 50),
    unread: s.unread + 1,
  });
}
export const openSheet = (sheet: Sheet | null) => set({ sheet });
export const setSearch = (search: string) => set({ search });
export const setSort = (patch: Partial<SortState>) => set({ sort: { ...get().sort, ...patch } });
export function clearHistory() {
  set({ history: [], positions: {} });
  toast("History cleared");
}

/* ---------- import & remove ---------- */
function probeDuration(blob: Blob): Promise<number> {
  return new Promise((res) => {
    const a = new Audio();
    const u = URL.createObjectURL(blob);
    const end = (d: number) => {
      URL.revokeObjectURL(u);
      res(d);
    };
    a.preload = "metadata";
    a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? a.duration : 0);
    a.onerror = () => end(0);
    a.src = u;
  });
}
const toSong = (r: MetaRec): Song => {
  const { cover, ...rest } = r;
  return cover ? { ...rest, coverUrl: URL.createObjectURL(cover) } : rest;
};

export async function addFiles(files: File[]) {
  const audioFiles = files.filter(
    (f) => f.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|weba)$/i.test(f.name),
  );
  if (!audioFiles.length) {
    toast.error("No audio files were selected.");
    return;
  }
  const id = toast.loading(`Adding ${audioFiles.length} song${audioFiles.length > 1 ? "s" : ""}…`);
  const mm = await import("music-metadata").catch(() => null);
  const added: Song[] = [];
  for (const [i, file] of audioFiles.entries()) {
    const base = file.name.replace(/\.[^.]+$/, "");
    const meta: MetaRec = {
      id: crypto.randomUUID(),
      title: base,
      artist: "Unknown artist",
      album: "Unknown album",
      genre: "Unknown",
      duration: 0,
      addedAt: Date.now() + i,
      sample: false,
      art: Math.floor(Math.random() * 6),
      folder: "My Music",
    };
    try {
      const tags = await mm?.parseBlob(file);
      const c = tags?.common;
      if (c?.title) meta.title = c.title;
      if (c?.artist) meta.artist = c.artist;
      if (c?.album) meta.album = c.album;
      const genre = c?.genres?.[0];
      if (genre) meta.genre = String(genre);
      if (tags?.format.duration) meta.duration = tags.format.duration;
      const pic = c?.picture?.[0];
      if (pic) meta.cover = new Blob([new Uint8Array(pic.data)], { type: pic.format });
    } catch {
      /* unreadable tags: keep the file name */
    }
    if (!meta.duration) meta.duration = await probeDuration(file);
    try {
      await dbPut(meta, file);
      added.push(toSong(meta));
    } catch {
      toast.error(`Could not save "${file.name}" — browser storage may be full.`);
    }
  }
  toast.dismiss(id);
  if (!added.length) return;
  const s = get();
  const ids = added.map((x) => x.id);
  set({
    userSongs: [...s.userSongs, ...added],
    queue: [...s.queue, ...ids],
    baseQueue: [...s.baseQueue, ...ids],
    currentId: s.currentId ?? ids[0] ?? null,
  });
  const msg = `${added.length} song${added.length > 1 ? "s" : ""} added to your library`;
  toast.success(msg);
  note(msg);
}

export async function removeSong(id: string) {
  const s = get();
  const song = findSong(id);
  if (!song) return;
  if (!song.sample && !song.uri) await dbDelete(id).catch(() => undefined);
  const wasCurrent = s.currentId === id;
  if (wasCurrent && audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  const queue = s.queue.filter((x) => x !== id);
  const before = s.queue.slice(0, s.qi).filter((x) => x === id).length;
  const qi = Math.min(Math.max(0, s.qi - before), Math.max(0, queue.length - 1));
  const lyrics = { ...s.lyrics };
  delete lyrics[id];
  set({
    userSongs: s.userSongs.filter((x) => x.id !== id),
    hiddenSamples: song.sample ? [...s.hiddenSamples, id] : s.hiddenSamples,
    favourites: s.favourites.filter((x) => x !== id),
    history: s.history.filter((h) => h.id !== id),
    playlists: s.playlists.map((p) => ({ ...p, songIds: p.songIds.filter((x) => x !== id) })),
    lyrics,
    queue,
    baseQueue: s.baseQueue.filter((x) => x !== id),
    qi,
    currentId: wasCurrent ? (queue[qi] ?? null) : s.currentId,
  });
  if (wasCurrent) useClock.setState({ time: 0, duration: findSong(get().currentId)?.duration ?? 0 });
  toast("Removed from library");
}

export async function resetAll() {
  audio?.pause();
  localStorage.removeItem(STORAGE_KEY);
  await dbDrop();
  location.reload();
}

/* ---------- start-up ---------- */
let started = false;
export async function initBee() {
  if (started) return;
  started = true;
  await useBee.persist.rehydrate();
  applyTheme();
  const recs = await dbAll().catch((): MetaRec[] => []);
  const imported = recs.sort((a, b) => a.addedAt - b.addedAt).map(toSong);
  const scanned = await scanNativeSongs().catch(() => [] as Song[]);
  const seen = new Set(scanned.map((x) => x.id));
  const userSongs = [...scanned, ...imported.filter((x) => !seen.has(x.id))];
  const s = get();
  const ids = allSongs({ userSongs, hiddenSamples: s.hiddenSamples }).map((x) => x.id);
  const qi = Math.max(0, s.lastSongId ? ids.indexOf(s.lastSongId) : 0);
  const currentId = ids[qi] ?? null;
  set({ userSongs, queue: ids, baseQueue: ids, qi, currentId, ready: true });
  useClock.setState({ duration: findSong(currentId)?.duration ?? 0 });
  setInterval(tickSleep, 1000);
}
