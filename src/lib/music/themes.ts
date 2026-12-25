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
  | "mic"
  | "search"
  | "folders";
export type ActionKey = "sleep" | "eq" | "lyrics" | "share" | "queue" | "sleepTimer";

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
  artwork: "circle" | "square" | "fade" | "rectangle";
  progress: "wave" | "slider" | "waveThick" | "dots";
  volume: "standard" | "pill" | "thin";
  actionStyle: "tile" | "circle";
  flatOnly?: boolean;
};

export const THEME_ORDER: ThemeId[] = ["lime", "terra", "teal", "navy", "white", "beige", "crimson", "universal", "emerald"];

export const THEMES: Record<ThemeId, ThemeDef> = {
  lime: {
    id: "lime",
    name: "Lime Charcoal",
    swatch: ["#c5f135", "#2a2c28", "#f2f6ea"],
    headline: "What do you want to hear?",
    nav: ["home", "browse", "library", "favourites", "profile"],
    actions: ["sleep", "eq", "lyrics", "queue"],
    extra: "none",
    volumeFirst: false, artwork: "circle", progress: "wave", volume: "standard", actionStyle: "tile",
  },
  terra: {
    id: "terra",
    name: "Terracotta Brown",
    swatch: ["#d5623b", "#5b2b1b", "#f8ead8"],
    headline: "Feel the music, every day.",
    nav: ["home", "discover", "library", "favourites"],
    actions: ["lyrics", "eq", "queue", "sleepTimer"],
    extra: "upnext",
    volumeFirst: true, artwork: "fade", progress: "waveThick", volume: "pill", actionStyle: "tile",
  },
  teal: {
    id: "teal",
    name: "Teal Yellow",
    swatch: ["#18a89d", "#f8cf30", "#f6f4ea"],
    headline: "What will you listen to today?",
    nav: ["home", "browse", "mic", "library", "profile"],
    actions: ["lyrics", "eq", "sleepTimer", "queue"],
    extra: "lyricsCard",
    volumeFirst: false, artwork: "circle", progress: "wave", volume: "standard", actionStyle: "tile",
  },
  navy: {
    id: "navy",
    name: "Navy Coral",
    swatch: ["#22327e", "#ff6140", "#f8efe2"],
    headline: "let's listen.",
    nav: ["home", "discover", "playlists", "favourites"],
    actions: ["lyrics", "eq", "sleepTimer", "queue"],
    extra: "lyricsPill",
    volumeFirst: true, artwork: "rectangle", progress: "dots", volume: "thin", actionStyle: "tile",
  },
  white: {
    id: "white",
    name: "Minimal White",
    swatch: ["#151515", "#ffffff", "#e8e8ee"],
    headline: "",
    nav: ["home", "songs", "playlists", "settings"],
    actions: ["sleep", "eq", "lyrics", "queue"],
    extra: "none",
    volumeFirst: false, artwork: "square", progress: "slider", volume: "standard", actionStyle: "tile",
  },
  beige: { id:"beige", name:"Beige Golden", swatch:["#f0b24a","#3a332a","#f3ead9"], headline:"Feel the music, every day.", nav:["home","search","favourites","profile"], actions:["sleep","eq","sleepTimer","queue"], extra:"lyricsPill", volumeFirst:false, artwork:"circle", progress:"wave", volume: "standard", actionStyle:"circle" },
  crimson: { id:"crimson", name:"Crimson Dark", swatch:["#e8262f","#171a21","#2a0d12"], headline:"What do you want to hear?", nav:["home","search","playlists","settings"], actions:["sleep","eq","sleepTimer","queue"], extra:"lyricsPill", volumeFirst:false, artwork:"circle", progress:"slider", volume: "standard", actionStyle:"circle", flatOnly:true },
  universal: { id:"universal", name:"Universal Yellow", swatch:["#ffd51f","#2f7fd0","#fff8e6"], headline:"Let's find your loop.", nav:["home","search","playlists","settings"], actions:["sleep","eq","sleepTimer","queue"], extra:"lyricsPill", volumeFirst:false, artwork:"square", progress:"slider", volume: "standard", actionStyle:"circle" },
  emerald: { id:"emerald", name:"Emerald Blue", swatch:["#18a957","#0b3b4a","#e8f6ff"], headline:"", nav:["home","songs","folders","playlists"], actions:["sleep","eq","lyrics","queue"], extra:"none", volumeFirst:false, artwork:"square", progress:"slider", volume: "standard", actionStyle:"circle" },
};
