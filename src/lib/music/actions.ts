import { toast } from "sonner";
import { openSheet } from "./store";
import { isNative, nativeShare, nativeVoiceSearch } from "./native";
import type { Song } from "./types";

export async function shareSong(song: Song | undefined) {
  if (!song) {
    toast("Nothing is playing yet.");
    return;
  }
  const text = `Listening to "${song.title}" by ${song.artist} on LoveBee`;
  if (isNative() && await nativeShare(song.uri ?? "", text)) return;
  try {
    if (typeof navigator.share === "function") {
      await navigator.share({ title: song.title, text, url: location.origin });
      return;
    }
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${text} — ${location.origin}`);
    toast.success("Copied to clipboard");
  } catch {
    openSheet({ t: "msg", title: "Share", text: `${text} — ${location.origin}` });
  }
}

type Recognition = {
  lang: string;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
};

export function voiceSearch(onText: (t: string) => void) {
  if (isNative()) {
    toast("Listening… say a song or artist");
    void nativeVoiceSearch().then((text) => {
      if (text) onText(text);
      else toast.error("Could not hear anything. Check microphone permission.");
    });
    return;
  }
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as
    | (new () => Recognition)
    | undefined;
  if (!Ctor) {
    openSheet({
      t: "msg",
      title: "Voice search",
      text: "Voice search is not supported on this phone. Type in the search bar on Home instead.",
    });
    return;
  }
  try {
    const r = new Ctor();
    r.lang = "en-US";
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript;
      if (text) onText(text);
    };
    r.onerror = () => toast.error("Could not hear anything. Check microphone permission.");
    r.start();
    toast("Listening… say a song or artist");
  } catch {
    toast.error("Voice search could not start.");
  }
}
