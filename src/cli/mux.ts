/**
 * Joins picture and sound: `npm run mux`. The picture is copied, only the audio is encoded, at 320k: with less, the claps
 * came back louder than full scale.
 */
import { parseArgs } from "node:util";
import { FPS, FRAMES } from "../film.ts";
import { countFrames, ffmpeg } from "./ffmpeg.ts";

const { values } = parseArgs({
  options: {
    picture: { type: "string", default: "out/picture.mp4" },
    sound: { type: "string", default: "out/audio/soundtrack.wav" },
    out: { type: "string", default: "out/ai-studio-new-film.mp4" },
  },
});

ffmpeg(
  "-i", values.picture, "-i", values.sound, "-map", "0:v:0", "-map", "1:a:0",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-ac", "2",
  "-t", String(FRAMES / FPS), "-movflags", "+faststart", values.out,
);
const count = countFrames(values.out);
if (count !== FRAMES) throw new Error(`${values.out} holds ${count} frames, expected ${FRAMES}`);
console.log(`${values.out}: ${count} frames, ${(FRAMES / FPS).toFixed(2)} s`);
