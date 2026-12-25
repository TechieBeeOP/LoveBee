import type { Song } from "./types";

const s = (
  n: number,
  title: string,
  artist: string,
  album: string,
  genre: string,
  duration: number,
  art: number,
): Song => ({
  id: `s${n}`,
  title,
  artist,
  album,
  genre,
  duration,
  addedAt: n,
  sample: true,
  art,
  folder: "Samples",
});

export const SAMPLES: Song[] = [
  s(1, "Golden Hour Vibes", "Luna Waves", "Chill Beats", "Chill", 32, 0),
  s(2, "Midnight Drive", "Neon Coast", "Midnight Drive", "Pop", 28, 1),
  s(3, "City Lights at Midnight", "Ayan Rahman", "Night Shift", "Dance", 30, 2),
  s(4, "Rain Over Dhaka", "Nila Chowdhury", "Dhaka Rain", "Chill", 26, 4),
  s(5, "The Art of Slow Mornings", "Bee Music", "Slow Mornings", "Acoustic", 34, 3),
  s(6, "Honey Rush", "The Hive Band", "Top Hits", "Hits", 30, 5),
];

export const SAMPLE_LYRICS = `[00:00]Sun is low, the sky turns gold
[00:05]Every street a story told
[00:10]Windows open, summer air
[00:15]Honey light is everywhere
[00:20]Hum along, the day is done
[00:25]Golden hour for everyone`;

const SCALES = [
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
  [0, 2, 3, 7, 8],
];

/** Renders a short melodic tone as a WAV file so sample songs really play. */
export function sampleBlob(id: string): Blob {
  const idx = Math.max(0, SAMPLES.findIndex((x) => x.id === id));
  const dur = SAMPLES[idx]?.duration ?? 30;
  const sr = 22050;
  const n = sr * dur;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  w(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, n * 2, true);

  let seed = (idx + 3) * 9973;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const scale = SCALES[idx % SCALES.length] ?? [0, 2, 4, 7, 9];
  const mel = Array.from({ length: 16 }, () => Math.floor(rnd() * 10));
  const root = 196 * 2 ** ((idx * 2) / 12);
  const beat = 0.26 + idx * 0.035;
  const note = (deg: number) => 2 ** (((scale[deg % 5] ?? 0) + 12 * Math.floor(deg / 5)) / 12);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const step = Math.floor(t / beat);
    const pos = t - step * beat;
    const f = root * note(mel[step % 16] ?? 0);
    const env = Math.exp(-pos * 5) * Math.min(1, pos * 200);
    const lead = Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(4 * Math.PI * f * t) * 0.2;
    const bf = (root / 2) * note(Math.floor(step / 8) % 5);
    const bass = Math.sin(2 * Math.PI * bf * t);
    const fade = Math.min(1, t / 0.4, (dur - t) / 1.5);
    const x = (lead * env * 0.5 + bass * 0.28) * fade * 0.7;
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
