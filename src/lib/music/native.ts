import { Capacitor, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import type { Song } from "./types";

type NativeSong = {
  id: string; title: string; artist: string; album: string; genre: string;
  duration: number; addedAt: number; folder: string; uri: string;
};
interface MediaLibraryPlugin {
  scan(): Promise<{ songs: NativeSong[] }>;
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
  }));
}

export function nativeUrl(uri: string): string {
  return Capacitor.convertFileSrc(uri);
}

/** Returns a cleanup function. Handler decides: close sheet / go back / exit. */
export function onBackButton(handler: () => void): () => void {
  if (!isNative()) return () => undefined;
  const sub = App.addListener("backButton", handler);
  return () => { void sub.then((h) => h.remove()); };
}
export function exitApp() { void App.exitApp(); }

/** Edge-to-edge: transparent status bar over the app, icons follow day/dark. */
export async function applySystemBars(dark: boolean): Promise<void> {
  if (!isNative()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setBackgroundColor({ color: "#00000000" });
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  } catch { /* older WebView: workflow Java patch still makes bars transparent */ }
}
