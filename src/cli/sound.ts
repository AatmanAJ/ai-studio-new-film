/** Mixes the soundtrack from the recordings in `audio/`: `npm run sound [-- --music track.mp3 --stems --out out/audio]` */
import { mkdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { effectsBus, musicBus } from "../sound/buses.ts";
import { decibels, FILM_SAMPLES, silence, writeWav, type Clip } from "../sound/clip.ts";
import { fade, limit, loudness, mix, peak, scale } from "../sound/dsp.ts";

/** Web delivery loudness. The ceiling leaves headroom for what AAC adds between samples. */
const TARGET_LUFS = -14;
const CEILING_DB = -2;

/** Loudness of the band before mastering, in LUFS. The effects are written against it, at their own levels. */
const MUSIC_LUFS = -16;

const { values } = parseArgs({
  options: {
    out: { type: "string", default: "out/audio" },
    music: { type: "string" },
    stems: { type: "boolean", default: false },
  },
});
mkdirSync(values.out, { recursive: true });

const music = musicBus(values.music);
const effects = effectsBus();
level(music, MUSIC_LUFS);

const master = silence(FILM_SAMPLES);
mix(master, music, 0);
mix(master, effects, 0);
// The limiter takes a little loudness away, so aim twice.
for (let pass = 0; pass < 2; pass++) {
  level(master, TARGET_LUFS);
  limit(master, decibels(CEILING_DB));
}
// The film opens inside a sound, so both ends need a fade.
fade(master, 0.008, 0.05);

writeWav(`${values.out}/soundtrack.wav`, master);
if (values.stems) {
  writeWav(`${values.out}/music.wav`, music);
  writeWav(`${values.out}/effects.wav`, effects);
}
report("music", music);
report("effects", effects);
report("master", master);

function level(clip: Clip, lufs: number): void {
  scale(clip, decibels(lufs - loudness(clip)));
}

function report(name: string, clip: Clip): void {
  const top = 20 * Math.log10(peak(clip));
  console.log(`${name.padEnd(8)} ${loudness(clip).toFixed(1)} LUFS, peak ${top.toFixed(1)} dBFS`);
}
