import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import type { Song } from "./types";

type NativeSong = {
  id: string; title: string; artist: string; album: string; genre: string;
  duration: number; addedAt: number; folder: string; uri: string; path?: string; coverUri?: string;
};
export type AudioOutput = { id: number; name: string; type: string; active: boolean };
interface MediaLibraryPlugin {
  scan(): Promise<{ songs: NativeSong[] }>;
  resolvePath(opts: { uri: string }): Promise<{ path: string }>;
  getAudioOutputs(): Promise<{ outputs: AudioOutput[] }>;
  setAudioOutput(opts: { id: number }): Promise<{ ok: boolean; name: string }>;
  setSystemBars(opts: { color: string; darkIcons: boolean }): Promise<void>;
}
const MediaLibrary = registerPlugin<MediaLibraryPlugin>("MediaLibrary");

export const isNative = () => Capacitor.isNativePlatform();

export async function scanNativeSongs(): Promise<Song[]> {
  if (!isNative()) return [];
  const { songs } = await MediaLibrary.scan();
  return songs.map((s, i) => ({
    id: `native-${s.id}`,
    title: s.title || "Unknown title",
    artist: s.artist || "Unknown artist",
    album: s.album || "Unknown album",
    genre: s.genre || "Unknown",
    duration: s.duration || 0,
    addedAt: s.addedAt || Date.now() - i,
    sample: false,
    art: Math.abs([...s.title].reduce((a, c) => a + c.charCodeAt(0), 0)) % 6,
    folder: s.folder || "Device Music",
    uri: s.uri,
    ...(s.path ? { path: s.path } : {}),
    ...(s.coverUri ? { coverUrl: Capacitor.convertFileSrc(s.coverUri) } : {}),
  }));
}

export function nativeUrl(uri: string): string {
  return Capacitor.convertFileSrc(uri);
}

/** Real file path -> WebView-playable URL. convertFileSrc only rewrites
 *  file:// paths to http://localhost/_capacitor_file_/...; a raw
 *  content:// URI passed to <audio> does not load in Android WebView. */
export function fileUrl(path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return Capacitor.convertFileSrc(`file://${encoded}`);
}

/** Resolve a content:// URI to a readable file path (DATA column, or a
 *  cache copy made natively when DATA is unavailable/unreadable). */
export async function resolveNativePath(uri: string): Promise<string | null> {
  if (!isNative()) return null;
  try {
    const r = await MediaLibrary.resolvePath({ uri });
    return r.path || null;
  } catch { return null; }
}

/** Returns a cleanup function. Handler decides: close sheet / go back / exit. */
export function onBackButton(handler: () => void): () => void {
  if (!isNative()) return () => undefined;
  const sub = App.addListener("backButton", handler);
  return () => { void sub.then((h) => h.remove()); };
}
export function exitApp() { void App.exitApp(); }

/** Solid status bar above the app (never overlays content), icons follow day/dark. */
export async function applySystemBars(dark: boolean, background = dark ? "#171a21" : "#f6f4ea"): Promise<void> {
  if (!isNative()) return;
  // Native first, each step independent: a StatusBar plugin failure must
  // never block the native bar colours (that left dark bars on light themes).
  try { await MediaLibrary.setSystemBars({ color: background, darkIcons: !dark }); } catch { /* ignore */ }
  try { await StatusBar.setOverlaysWebView({ overlay: false }); } catch { /* ignore */ }
  try { await StatusBar.setBackgroundColor({ color: background }); } catch { /* ignore */ }
  try { await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }); } catch { /* ignore */ }
  try { await StatusBar.show(); } catch { /* ignore */ }
}

export async function getAudioOutputs(): Promise<AudioOutput[]> {
  if (!isNative()) return [{ id: -1, name: "Phone speaker", type: "speaker", active: true }];
  const { outputs } = await MediaLibrary.getAudioOutputs();
  // Dedupe same name+type (Bluetooth often appears as both A2DP and SCO).
  const seen = new Set<string>();
  return outputs.filter((o) => {
    const k = `${o.type}:${o.name}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export async function setAudioOutput(id: number): Promise<{ ok: boolean; name: string }> {
  if (!isNative()) return { ok: false, name: "" };
  return MediaLibrary.setAudioOutput({ id });
}

/* ---------- background playback (foreground service + native player) ---------- */
export type QueueItem = { id: string; uri: string; title: string; artist: string; album: string; duration: number };
export type PlaybackState = { running: boolean; playing: boolean; webMode: boolean; id: string; index: number; position: number; duration: number; event?: string };
interface PlaybackPlugin {
  playQueue(opts: { queue: string; index: number; repeat: string; volume: number; autoplay: boolean; position: number; sleepEnd?: boolean }): Promise<void>;
  shareSong(opts: { uri: string; text: string }): Promise<void>;
  voiceSearch(): Promise<{ text: string }>;
  setSleepEnd(opts: { sleepEnd: boolean }): Promise<void>;
  webPlayback(opts: { id: string; title: string; artist: string; playing: boolean }): Promise<void>;
  pausePlayback(): Promise<void>; resumePlayback(): Promise<void>;
  nextTrack(): Promise<void>; prevTrack(): Promise<void>; stopPlayback(): Promise<void>;
  seekPlayback(opts: { position: number }): Promise<void>;
  setPlaybackVolume(opts: { volume: number }): Promise<void>;
  getPlaybackState(): Promise<PlaybackState>;
  updateQueue(opts: { queue: string; repeat: string }): Promise<void>;
  setEqualizer(opts: { on: boolean; gains: string; bass: number; virt: number }): Promise<void>;
  addListener(event: string, cb: (data: never) => void): Promise<{ remove: () => void }>;
}
const Playback = MediaLibrary as unknown as PlaybackPlugin;

export const nativePlayQueue = async (queue: QueueItem[], index: number, repeat: string, volume: number, autoplay = true, position = 0, sleepEnd = false): Promise<boolean> => {
  if (!isNative()) return false;
  try { await Playback.playQueue({ queue: JSON.stringify(queue), index, repeat, volume, autoplay, position, sleepEnd }); return true; }
  catch { return false; }
};
export const nativeWebPlayback = (id: string, title: string, artist: string, playing: boolean) =>
  isNative() ? Playback.webPlayback({ id, title, artist, playing }).catch(() => undefined) : Promise.resolve();
export const nativeResume = () => (isNative() ? Playback.resumePlayback().catch(() => undefined) : Promise.resolve());
export const nativePause = () => (isNative() ? Playback.pausePlayback().catch(() => undefined) : Promise.resolve());
export const nativeNext = () => (isNative() ? Playback.nextTrack().catch(() => undefined) : Promise.resolve());
export const nativePrev = () => (isNative() ? Playback.prevTrack().catch(() => undefined) : Promise.resolve());
export const nativeStop = () => (isNative() ? Playback.stopPlayback().catch(() => undefined) : Promise.resolve());
export const nativeSeek = (position: number) => (isNative() ? Playback.seekPlayback({ position }).catch(() => undefined) : Promise.resolve());
export const nativeVolume = (volume: number) => (isNative() ? Playback.setPlaybackVolume({ volume }).catch(() => undefined) : Promise.resolve());
export async function nativePlaybackState(): Promise<PlaybackState | null> {
  if (!isNative()) return null;
  return Playback.getPlaybackState().catch(() => null);
}
export function onPlaybackEvent<T>(event: "playbackState" | "playbackControl" | "needLoad", cb: (data: T) => void): void {
  if (!isNative()) return;
  void Playback.addListener(event, cb as (data: never) => void).catch(() => undefined);
}

export const nativeUpdateQueue = (queue: QueueItem[], repeat: string) =>
  isNative() ? Playback.updateQueue({ queue: JSON.stringify(queue), repeat }).catch(() => undefined) : Promise.resolve();

export const nativeEqualizer = (on: boolean, gains: number[], bass: number, virt: number) =>
  isNative() ? Playback.setEqualizer({ on, gains: gains.join(","), bass, virt }).catch(() => undefined) : Promise.resolve();

export const nativeShare = async (uri: string, text: string): Promise<boolean> => {
  if (!isNative()) return false;
  try { await Playback.shareSong({ uri, text }); return true; } catch { return false; }
};
export const nativeVoiceSearch = async (): Promise<string | null> => {
  if (!isNative()) return null;
  try { const r = await Playback.voiceSearch(); return r.text || null; } catch { return null; }
};
export const nativeSleepEnd = (sleepEnd: boolean) =>
  isNative() ? Playback.setSleepEnd({ sleepEnd }).catch(() => undefined) : Promise.resolve();
