import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { FPS, FRAMES } from "../film.ts";
import { decibels, decode, FILM_SAMPLES, RATE, sampleOf, silence, writeWav, type Clip } from "./clip.ts";
import { attack, glide, hollow, limit, loudness, peak, repitch, ride } from "./dsp.ts";
import { EFFECTS } from "./effects.ts";
import { INSTRUMENTS, type Instrument } from "./instruments.ts";
import { RECORDINGS, type Recording } from "./recordings.ts";
import { midi, read, secondsAt } from "./sampler.ts";
import { AFTER_TAPE, SCORE } from "./score.ts";

const tone = (hz: number, amplitude: number, seconds: number): Clip => {
  const clip = silence(seconds * RATE);
  for (let i = 0; i < clip.left.length; i++) {
    clip.left[i] = clip.right[i] = amplitude * Math.sin((2 * Math.PI * hz * i) / RATE);
  }
  return clip;
};

/** Loudest sample in a stretch of the left channel, in seconds. */
const peakBetween = (clip: Clip, from: number, to: number): number =>
  Math.max(...clip.left.subarray(from * RATE, to * RATE).map(Math.abs));

test("the soundtrack is as long as the picture, to the sample", () => {
  assert.equal(FILM_SAMPLES, Math.round((2041 * 1001 * 48_000) / 30_000));
  assert.equal(sampleOf(1), 1602);
  assert.equal(sampleOf(30_000 / 1001), RATE);
});

test("a clip survives being written and read back", () => {
  const folder = mkdtempSync(join(tmpdir(), "film-"));
  try {
    const clip = tone(440, 0.5, 0.1);
    clip.right.fill(-1);
    writeWav(join(folder, "tone.wav"), clip);
    const back = decode(join(folder, "tone.wav"));
    assert.equal(back.left.length, clip.left.length);
    for (let i = 0; i < clip.left.length; i++) {
      assert.ok(Math.abs(back.left[i] - clip.left[i]) < 1e-6 && Math.abs(back.right[i] - clip.right[i]) < 1e-6, `sample ${i}`);
    }
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("the loudness meter reads the BS.1770 reference tone", () => {
  assert.ok(Math.abs(loudness(tone(997, decibels(-20), 3)) - -20) < 0.1);
});

test("the limiter holds its ceiling", () => {
  const clip = tone(220, 1.6, 1);
  limit(clip, decibels(-2));
  assert.ok(peak(clip) <= decibels(-2) * 1.0001);
});

test("repitching up an octave halves the length", () => {
  assert.ok(Math.abs(repitch(tone(440, 0.5, 1), 12).left.length - RATE / 2) <= 1);
});

test("a glide that rises an octave plays its source faster and faster", () => {
  const ramp = silence(RATE);
  for (let i = 0; i < RATE; i++) ramp.left[i] = i;
  const { left } = glide(ramp, [[0, 0], [0.5, 12]]);
  assert.ok(Math.abs(left[101] - left[100] - 1) < 0.01);
  const late = 0.5 * RATE - 100;
  assert.ok(Math.abs(left[late + 1] - left[late] - 2) < 0.02);
});

test("a ride moves in straight lines of decibels and holds at the end", () => {
  const clip = silence(RATE);
  clip.left.fill(1);
  ride(clip, [[0, 0], [0.5, -20]]);
  assert.ok(Math.abs(clip.left[0.25 * RATE] - decibels(-10)) < 1e-4);
  assert.ok(Math.abs(clip.left[0.9 * RATE] - decibels(-20)) < 1e-6);
});

test("hollowing takes out the octave and keeps the note", () => {
  const [note, octave] = [tone(100, 0.4, 0.5), tone(200, 0.4, 0.5)];
  hollow(note, 100, -6);
  hollow(octave, 100, -6);
  assert.ok(peakBetween(note, 0.2, 0.4) > 0.55);
  assert.ok(peakBetween(octave, 0.2, 0.4) < 0.21);
});

test("the attack is the transient, not the start of the file", () => {
  const clip = silence(RATE);
  clip.right[1200] = 0.5;
  assert.equal(attack(clip), 1200);
});

test("every cue is inside the film and every recording is in the repository", () => {
  for (const { sound, frame } of EFFECTS) assert.ok(frame >= 0 && frame < FRAMES, `${sound} at ${frame}`);
  const played = new Set(EFFECTS.map(({ sound }) => sound));
  const folders = new Set<string>();
  for (const [name, { folder = name, takes }] of Object.entries<Recording>(RECORDINGS)) {
    assert.ok([...played].some((sound) => sound === name), `${name} is never played`);
    folders.add(folder);
    for (let take = 1; take <= takes; take++) assert.ok(existsSync(`audio/effects/${folder}/${take}.ogg`), `${folder}/${take}`);
  }
  assert.deepEqual(readdirSync("audio/effects").sort(), [...folders].sort());
});

test("the notation reads the way score.ts describes it", () => {
  assert.equal(midi("b1"), 35);
  assert.equal(midi("fs4"), 66);
  assert.throws(() => midi("h2"));
  assert.deepEqual(read({ instrument: "keys", line: "d4 = . g2+d3! a4," }), [
    { step: 0, steps: 2, pitch: 62, accent: 0 },
    { step: 3, steps: 1, pitch: 43, accent: 2 },
    { step: 3, steps: 1, pitch: 50, accent: 2 },
    { step: 4, steps: 1, pitch: 69, accent: -2 },
  ]);
  assert.deepEqual(read({ instrument: "kick", line: "X..x o" }).map(({ step, accent }) => [step, accent]), [[0, 2], [3, 0], [4, -9]]);
});

test("every instrument's recordings are in the repository", () => {
  for (const [name, { folder = name, notes, strokes = 0 }] of Object.entries<Instrument>(INSTRUMENTS)) {
    const files = notes ?? Array.from({ length: strokes }, (_, i) => String(i + 1));
    assert.ok(files.length > 0, name);
    for (const file of files) assert.ok(existsSync(`audio/instruments/${folder}/${file}.ogg`), `${folder}/${file}`);
  }
});

test("the score stays inside the film, and close to a recorded note", () => {
  for (const part of [...SCORE, ...AFTER_TAPE]) {
    const roots = INSTRUMENTS[part.instrument].notes?.map(midi);
    const events = read(part);
    assert.ok(events.length > 0, `${part.instrument} in bar ${part.bar} plays nothing`);
    for (const { step, pitch } of events) {
      const at = secondsAt(part, step);
      assert.ok(at < FRAMES / FPS, `${part.instrument} at ${at.toFixed(2)} s`);
      if (pitch === undefined || !roots) continue;
      const shift = Math.min(...roots.map((root) => Math.abs(root - pitch)));
      assert.ok(shift <= 12, `${part.instrument} at ${at.toFixed(2)} s is ${shift} semitones from the nearest recording`);
    }
  }
});
