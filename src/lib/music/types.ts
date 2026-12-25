export type Song = {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number;
  addedAt: number;
  sample: boolean;
  art: number;
  folder: string;
  coverUrl?: string;
};
export type Playlist = { id: string; name: string; songIds: string[]; createdAt: number };
export type Repeat = "off" | "all" | "one";
export type SortKey = "added" | "title" | "artist" | "duration" | "plays";
export type SortState = { key: SortKey; desc: boolean; only: "all" | "fav" | "mine" | "samples" };
export type EqState = { on: boolean; gains: number[]; bass: number; virt: number; preset: string };
export type ThemeId = "lime" | "terra" | "teal" | "navy" | "white";
