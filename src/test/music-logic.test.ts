import { describe, expect, it } from "vitest";
import { activeLine, nextIndex, parseLyrics, searchSongs, sortSongs } from "@/lib/music/logic";
import { SAMPLES } from "@/lib/music/samples";

describe("repeat modes", () => {
  it("off stops after the last song", () => {
    expect(nextIndex(3, 1, "off")).toBe(2);
    expect(nextIndex(3, 2, "off")).toBeNull();
  });
  it("all wraps to the first song", () => expect(nextIndex(3, 2, "all")).toBe(0));
  it("one replays the same song", () => expect(nextIndex(3, 1, "one")).toBe(1));
});

describe("lyrics", () => {
  it("highlights the timed line for the current time", () => {
    const { timed, lines } = parseLyrics("[00:00]First\n[00:05.50]Second\n[01:10]Third");
    expect(timed).toBe(true);
    expect(lines.map((l) => l.t)).toEqual([0, 5.5, 70]);
    expect(activeLine(lines, 6)).toBe(1);
    expect(activeLine(lines, 80)).toBe(2);
  });
  it("keeps plain lyrics untimed", () => {
    expect(parseLyrics("Hello\n\nWorld")).toEqual({
      timed: false,
      lines: [
        { t: null, text: "Hello" },
        { t: null, text: "World" },
      ],
    });
  });
});

describe("library lists", () => {
  it("searches by title or artist", () => {
    expect(searchSongs(SAMPLES, "neon").map((s) => s.id)).toEqual(["s2"]);
    expect(searchSongs(SAMPLES, "honey").map((s) => s.id)).toEqual(["s6"]);
  });
  it("sorts by play count, most played first", () => {
    const sorted = sortSongs(SAMPLES, { key: "plays", desc: true, only: "all" }, { s4: 9, s2: 3 }, []);
    expect(sorted.slice(0, 2).map((s) => s.id)).toEqual(["s4", "s2"]);
  });
  it("filters to favourites only", () => {
    const only = sortSongs(SAMPLES, { key: "title", desc: false, only: "fav" }, {}, ["s3"]);
    expect(only.map((s) => s.id)).toEqual(["s3"]);
  });
});
