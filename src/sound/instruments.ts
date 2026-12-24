/**
 * The band: recorded synthesizers, a recorded choir, mallets and drums. Every instrument is a handful of short
 * recordings in `audio/instruments/<name>/`, all CC0 (see audio/CREDITS.md). They are trimmed to the attack, tuned and
 * matched in level, so a file is its note.
 */
import type { Bell, Curve, Tone } from "./dsp.ts";

export interface Instrument extends Tone {
  /** The recorded notes, one file each. A note in between is played from the nearest one. */
  readonly notes?: readonly string[];
  /** Or, for an instrument without pitch, how many recorded strokes there are. They are used in turn. */
  readonly strokes?: number;
  /** The folder, when two instruments share their recordings. */
  readonly folder?: string;
  /** Semitones, by varispeed: a drum tuned up or down before anything else happens to it. */
  readonly tune?: number;
  /** dB. With these, a part at level 0 sits where it should in the band. */
  readonly level: number;
  readonly pan?: number;
  /** Cents between two copies, one in each speaker: how a mono synthesizer is made wide. */
  readonly spread?: number;
  /** Seconds by which the right copy may come late, a new lag for every note, so the pair never moves as one. */
  readonly lag?: number;
  /** Seconds behind the beat. */
  readonly late?: number;
  /** Seconds a note takes to come in, and to fade once its written length is over. */
  readonly swell?: number;
  readonly release?: number;
  /** Seconds a sound rings whatever its written length, a little different each time: the shortest and the longest. */
  readonly ring?: readonly [shortest: number, longest: number];
  /** How each note bends into its pitch, in semitones. */
  readonly scoop?: Curve;
  /** dB over the first moments of each note, for a sound that blooms late and should strike. */
  readonly strike?: Curve;
  /** dB of the half-period copy that hollows out a pulse wave, and bells that sit on overtones of the note. */
  readonly hollow?: number;
  readonly overtones?: readonly (Omit<Bell, "hz"> & { readonly times: number })[];
  /** dB sent to the concert hall. */
  readonly hall?: number;
  /** Steps back for every kick drum. */
  readonly pumped?: boolean;
}

export type InstrumentName =
  | "bass" | "low" | "keys" | "drop" | "ping" | "pluck" | "chip" | "marimba" | "stab" | "pad" | "choir" | "glow"
  | "fall" | "climb" | "kick" | "snare" | "clap" | "spray" | "tick" | "rim";

const SINE_KEYS = ["d3", "fs3", "as3", "d4", "fs4", "as4", "d5", "fs5", "as5", "d6", "fs6", "as6"];
const CHORD_NOTES = ["c3", "ds3", "fs3", "a3", "c4", "ds4", "fs4", "a4", "c5", "ds5", "fs5"];

export const INSTRUMENTS: Readonly<Record<InstrumentName, Instrument>> = {
  /** Roland Juno-6, pulse wave. */
  bass: {
    notes: ["e1", "fs1", "gs1", "as1", "c2", "d2", "e2", "fs2", "gs2"], level: 0, spread: 9, lag: 0.005, release: 0.03,
    lowpass: 1100, bells: [{ hz: 60, db: 3.5, q: 0.8 }],
    hollow: -12, overtones: [{ times: 3, db: 6, q: 4 }, { times: 5, db: 10, q: 4 }],
  },
  /** One long note of the same Juno: the ground opening under the picture. */
  low: { notes: ["d2"], level: 10, release: 0.8, lowpass: 80 },
  /** Roland Juno-6, a plucked sine: the round keys of the opening. */
  keys: { notes: SINE_KEYS, level: -5, spread: 8, lag: 0.006, release: 0.5, hall: -9 },
  /** The same pluck, scooped up from below like a drop into a glass. */
  drop: { folder: "keys", notes: SINE_KEYS, level: -4, release: 0.07, scoop: [[0, -12], [0.09, 0]], hall: -14 },
  /** And cut short: the even eighths of the second half. */
  ping: { folder: "keys", notes: SINE_KEYS, level: -7, ring: [0.1, 0.125], pan: 0.06, hall: -16 },
  /** Roland Jupiter-4: a short, nasal pluck, here with the brass taken out of it. */
  pluck: {
    notes: ["e3", "gs3", "c4", "e4", "gs4", "c5", "e5", "gs5"], level: -8, ring: [0.15, 0.17], release: 0.09,
    lowpass: 1600, strike: [[0, 6], [0.025, 5], [0.06, 0]], hall: -22,
  },
  /** The same recordings at twice the speed, so an octave higher than written: the tick at the front of a wooden note. */
  chip: {
    folder: "pluck", notes: ["e3", "gs3", "c4", "e4", "gs4", "c5", "e5", "gs5"], tune: 12, level: -12, ring: [0.06, 0.06],
    lowpass: 3200, hall: -30,
  },
  marimba: {
    notes: ["f2", "c3", "g3", "b3", "f4", "c5", "g5", "b5"], level: -9, ring: [0.13, 0.145], hall: -28,
    strike: [[0, 11], [0.02, 9], [0.06, 0]],
  },
  /** Roland Juno-6, pulse-width pluck: chords in short strokes. */
  stab: { notes: CHORD_NOTES, level: -6.5, spread: 14, lag: 0.008, release: 0.08, lowpass: 3000, hall: -16, pumped: true },
  /** Roland Jupiter-4, strings patch. */
  pad: {
    notes: CHORD_NOTES, level: -19, spread: 18, lag: 0.01, release: 0.5, lowpass: 3000, highpass: 180, hall: -12,
    pumped: true,
  },
  /** One singer on "ah", recorded note by note and kept far back, where the vowel is only warmth. */
  choir: {
    notes: ["ds3", "fs3", "a3", "c4", "ds4", "fs4", "a4"], level: -26, spread: 12, lag: 0.012, release: 0.6,
    lowpass: 1600, highpass: 180, hall: -8, pumped: true,
  },
  /** A vibraphone played with a bow. */
  glow: { notes: ["e4", "g4", "d5", "a5", "e6"], level: -25, spread: 6, lag: 0.01, release: 0.9, hall: -6 },
  /** A motor running down, in two voices that part: the bass falls, and an overtone of strings climbs. */
  fall: { folder: "low", notes: ["d2"], level: 4, release: 0.09, lowpass: 400, scoop: [[0, 0], [0.7, -10]] },
  climb: {
    folder: "pad", notes: CHORD_NOTES, level: -11, swell: 0.03, release: 0.09, highpass: 250, lowpass: 1200,
    scoop: [[0, 0], [0.7, 7]],
  },
  kick: { strokes: 1, tune: -3, level: 2.5, ring: [0.125, 0.135] },
  /** Tuned down an octave, to a low papery hit. The claps on top of it make the crack. */
  snare: { strokes: 2, tune: -12, level: -4.5, ring: [0.125, 0.125] },
  clap: { strokes: 4, level: -1, spread: 20, lag: 0.018, bells: [{ hz: 1800, db: -3, q: 1 }] },
  /** The same hands a moment later, without their weight. */
  spray: { folder: "clap", strokes: 4, level: -2, late: 0.028, spread: 24, lag: 0.012, ring: [0.13, 0.15], highpass: 3000 },
  tick: { strokes: 4, level: -18, ring: [0.03, 0.045], pan: 0.12 },
  rim: { strokes: 2, level: -6.5, ring: [0.085, 0.085], pan: -0.12, bells: [{ hz: 2800, db: 4, q: 1 }], hall: -20 },
};
