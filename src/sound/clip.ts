/** Stereo audio in memory: 48 kHz floats. ffmpeg decodes the recordings; the mix is written as WAV. */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { FPS, FRAMES } from "../film.ts";

export const RATE = 48_000;
export const FILM_SAMPLES = Math.round((FRAMES / FPS) * RATE);

/** The sample at which a picture frame appears. A frame lasts 1,601.6 samples, so its start is rounded, never its length. */
export const sampleOf = (frame: number): number => Math.round((frame / FPS) * RATE);

export interface Clip {
  readonly left: Float32Array;
  readonly right: Float32Array;
}

export const silence = (samples: number): Clip => ({
  left: new Float32Array(samples),
  right: new Float32Array(samples),
});

export const channels = (clip: Clip): readonly Float32Array[] => [clip.left, clip.right];

export const excerpt = (clip: Clip, from: number, to: number): Clip => ({
  left: clip.left.slice(from, to),
  right: clip.right.slice(from, to),
});

export const reversed = (clip: Clip): Clip => ({
  left: clip.left.slice().reverse(),
  right: clip.right.slice().reverse(),
});

export const decibels = (db: number): number => 10 ** (db / 20);

export interface Trim {
  /** Source seconds. */
  readonly from?: number;
  readonly to?: number;
}

export function decode(file: string, { from = 0, to }: Trim = {}): Clip {
  const trim = `atrim=${from}${to === undefined ? "" : `:${to}`}`;
  const bytes = execFileSync(
    "ffmpeg",
    [
      "-v", "error", "-xerror", "-i", file, "-map", "0:a:0",
      "-af", `aresample=${RATE},${trim}`, "-ac", "2", "-ar", String(RATE), "-f", "f32le", "-",
    ],
    { maxBuffer: 2 ** 30 },
  );
  const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  if (samples.length === 0) throw new Error(`${file} holds no audio between ${from} and ${to ?? "its end"} s`);
  const clip = silence(samples.length / 2);
  for (let i = 0; i < clip.left.length; i++) {
    clip.left[i] = samples[2 * i];
    clip.right[i] = samples[2 * i + 1];
  }
  return clip;
}

/** Writes a 24-bit PCM WAV: a 44-byte header, then the samples, left and right in turn. */
export function writeWav(file: string, clip: Clip): void {
  const [HEADER, CHANNELS, BYTES] = [44, 2, 3];
  const FULL_SCALE = 2 ** 23 - 1;
  const size = clip.left.length * CHANNELS * BYTES;
  const wav = Buffer.alloc(HEADER + size);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(HEADER - 8 + size, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(CHANNELS, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * CHANNELS * BYTES, 28);
  wav.writeUInt16LE(CHANNELS * BYTES, 32);
  wav.writeUInt16LE(BYTES * 8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(size, 40);
  let at = HEADER;
  for (let i = 0; i < clip.left.length; i++) {
    for (const sample of [clip.left[i], clip.right[i]]) {
      at = wav.writeIntLE(Math.round(Math.max(-1, Math.min(1, sample)) * FULL_SCALE), at, BYTES);
    }
  }
  writeFileSync(file, wav);
}
