import type { ThemeId } from "./types";

export type NavKey =
  | "home"
  | "browse"
  | "discover"
  | "library"
  | "favourites"
  | "profile"
  | "playlists"
  | "songs"
  | "settings"
  | "mic";
export type ActionKey = "sleep" | "eq" | "lyrics" | "share" | "queue";

export type ThemeDef = {
  id: ThemeId;
  name: string;
  /** Preview colours shown on the theme cards in Settings. */
  swatch: [string, string, string];
  headline: string;
  nav: NavKey[];
  actions: ActionKey[];
  extra: "none" | "upnext" | "lyricsCard" | "lyricsPill";
  volumeFirst: boolean;
};

export const THEME_ORDER: ThemeId[] = ["lime", "terra", "teal", "navy", "white"];

export const THEMES: Record<ThemeId, ThemeDef> = {
  lime: {
    id: "lime",
    name: "Lime Charcoal",
    swatch: ["#c5f135", "#2a2c28", "#f2f6ea"],
    headline: "What do you want to hear?",
    nav: ["home", "browse", "library", "favourites", "profile"],
    actions: ["sleep", "eq", "lyrics", "queue"],
    extra: "none",
    volumeFirst: false,
  },
  terra: {
    id: "terra",
    name: "Terracotta Brown",
    swatch: ["#d5623b", "#5b2b1b", "#f8ead8"],
    headline: "Feel the music, every day.",
    nav: ["home", "discover", "library", "favourites"],
    actions: ["sleep", "eq", "lyrics", "share"],
    extra: "upnext",
    volumeFirst: true,
  },
  teal: {
    id: "teal",
    name: "Teal Yellow",
    swatch: ["#18a89d", "#f8cf30", "#f6f4ea"],
    headline: "What will you listen to today?",
    nav: ["home", "browse", "mic", "library", "profile"],
    actions: ["sleep", "eq", "share", "queue"],
    extra: "lyricsCard",
    volumeFirst: false,
  },
  navy: {
    id: "navy",
    name: "Navy Coral",
    swatch: ["#22327e", "#ff6140", "#f8efe2"],
    headline: "let's listen.",
    nav: ["home", "discover", "playlists", "favourites"],
    actions: ["sleep", "eq", "share", "queue"],
    extra: "lyricsPill",
    volumeFirst: true,
  },
  white: {
    id: "white",
    name: "Minimal White",
    swatch: ["#151515", "#ffffff", "#e8e8ee"],
    headline: "",
    nav: ["home", "songs", "playlists", "settings"],
    actions: [],
    extra: "none",
    volumeFirst: false,
  },
};
