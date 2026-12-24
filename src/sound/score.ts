/**
 * The score, written out: 34 bars of 4/4 in B minor at 120 BPM. Bar 1 starts at 0.315 s, so the drums enter in bar 5
 * with the logo and stop in bar 32 with the last word.
 *
 * A line is a row of sixteenths. For an instrument with notes they are separated by spaces:
 *
 *   b1        a note            .      nothing (a held note stops here)
 *   =         hold it on        d3+a3  a chord
 *   b1!       a little louder   b1,    softer
 *
 * Sharps are written with an s: fs4 is F sharp. For an instrument without notes, each character is a step: X loud,
 * x normal, o soft, anything but a space nothing.
 */
import type { Curve } from "./dsp.ts";
import type { InstrumentName } from "./instruments.ts";

export const FIRST_DOWNBEAT = 0.315;
export const BEAT = 0.5;
export const STEPS_PER_BEAT = 4;
export const BEATS_PER_BAR = 4;

export interface Echo {
  /** Beats between repeats, how many, and how much each one loses in dB. Repeats swap sides. */
  readonly every: number;
  readonly times: number;
  readonly fall: number;
}

/** How a part is played, beyond its notes. */
export interface Touch {
  readonly echo?: Echo;
  /** dB at the last note, when the part grows or fades from its level. */
  readonly to?: number;
  /** A fader and a pitch bend over each note's own time. The bend replaces the instrument's scoop. */
  readonly ride?: Curve;
  readonly bend?: Curve;
  /** Seconds each note takes to fade, in place of the instrument's own. */
  readonly release?: number;
  /** Hz above which the part is shut off, as if it came through a wall. */
  readonly muffled?: number;
}

export interface Part extends Touch {
  readonly instrument: InstrumentName;
  /** Counted from 1. A half is two beats in. */
  readonly bar: number;
  readonly line: string;
  readonly level: number;
}

type Lines = string | readonly string[];

/** `lines` may be a list of bars or phrases, played one after the other. */
const play = (instrument: InstrumentName, bar: number, lines: Lines, level = 0, touch: Touch = {}): Part =>
  ({ ...touch, instrument, bar, line: [lines].flat().join(" "), level });

/** So many bars, going through `lines` and starting again with the first. */
const loop = (bars: number, ...lines: readonly string[]): readonly string[] =>
  Array.from({ length: bars }, (_, bar) => lines[bar % lines.length]);

/** The same for lines that belong to the four chords: `bar` says which of them comes first. */
const round = (bar: number, bars: number, lines: readonly string[]): readonly string[] =>
  Array.from({ length: bars }, (_, i) => lines[(bar - 1 + i) % lines.length]);

/** Two repeats a dotted eighth apart; one an eighth later; and a wall close by. */
const DOTTED: Echo = { every: 0.75, times: 2, fall: 10 };
const SINGLE: Echo = { every: 0.5, times: 1, fall: 12 };
const WALL: Echo = { every: 0.058, times: 1, fall: 8 };

// Four chords go round for the whole film, a bar each.
const B_MINOR = "b3+d4+fs4+a4";
const F_SHARP_MINOR = "a3+cs4+e4+fs4";
const A_NINE = "a3+cs4+e4+b4";
const D_SIX = "a3+d4+fs4+b4";
const CHORDS = [B_MINOR, F_SHARP_MINOR, A_NINE, D_SIX];
/** Two notes out of each, for the softer strokes between. */
const PAIRS = ["fs4+a4", "e4+fs4", "e4+b4", "d4+fs4"];

const BAR = 16;
const rest = (steps: number): string => Array(steps).fill(".").join(" ");
const hold = (notes: string, steps = BAR): string => `${notes}${" =".repeat(steps - 1)}`;
/** A chord in short strokes, on the steps marked with an x. */
const strike = (chord: string, steps: string): string =>
  [...steps].map((step) => (step === "x" ? chord : ".")).join(" ");

// The bass holds each root through the snare's place, then answers it three times. The last one leans into the next bar.
const pulse = (root: string): string => `${root} = . . . . ${root} = . ${root} = . ${root} = ${root}! =`;
const BASS = ["b1", "fs1", "a1", "d2"].map(pulse);

const KICK = "X.....x.X.......";
const KICK_LATE = "X.......X.x.....";
const KICKS = [KICK, KICK_LATE, KICK, KICK];
const BACKBEAT = "....X.......X...";
const TICK = "x.o.o.x.x.o.o.x.";
const TICK_BUSY = "x.ooo.x.x.oxo.xo";
const RIM = "..............x.";
const REST = "................";

const backbeat = (bar: number, lines: Lines, level = 0): Part[] =>
  (["snare", "clap", "spray"] as const).map((instrument) => play(instrument, bar, lines, level));

const drums = (bar: number, bars: number, level = 0): Part[] => [
  play("kick", bar, loop(bars, ...KICKS), level),
  ...backbeat(bar, loop(bars, BACKBEAT), level),
  play("tick", bar, loop(bars, TICK, TICK, TICK, TICK_BUSY), level),
  play("rim", bar, loop(bars, RIM, REST), level, { echo: WALL }),
];

const chords = (instrument: "pad" | "choir", bar: number, bars: number, level = 0, touch: Touch = {}): Part =>
  play(instrument, bar, round(bar, bars, CHORDS.map((chord) => hold(chord))), level, touch);

const stabs = (bar: number, bars: number, steps: string, level = 0, notes = CHORDS): Part =>
  play("stab", bar, round(bar, bars, notes.map((chord) => strike(chord, steps))), level);

// The round keys: a question high up, a stepping answer below it. The very first note is asked an octave lower.
const KEYS = [
  "fs5 = = . b4 = . . d5 = = = . . a4 .",
  "e5 = = . cs5 = . . a4 = = = . . e5 .",
  "b4 = = . e5 = . . cs5 = = = . . b4 .",
  "a4 = = . fs5 = . . e5 = d5 = = = = =",
];
const KEYS_ALONE = [KEYS[0].replace("fs5", "fs4,").replace("b4", "b4,"), ...KEYS.slice(1)];
const KEYS_LOW = [
  ". . . . . . . . b3 . fs3 . a3 . d4 .",
  "a3 . . . fs3 . . . cs4 . a3 . e3 . . .",
  "a3 . . . e3 . . . b3 . a3 . cs4 . . .",
  "d3 . . . a3 . . . fs3 . a3 . b3 . d4 .",
];

// The drop: a wet little call and two answers, in the bars that lead somewhere. Over the A chord it has other notes, and
// from bar 19 on two knocks before the call.
const DROP = ". . fs5! = . . d5, . b4, . . . . . . .";
const DROP_OVER_A = ". . a5! = . . e5, . cs5, . . . . . . .";
const DROP_KNOCKING = "e5, . cs5, . a5! = . . e5, . cs5, .";

// A line of even eighths, leaning on every other one, and its shadow an octave below, which leans harder.
const PING = [
  "fs6! . b5 . e6! . b5 . fs6! . d6 . a6! . d6 .",
  "e6! . a5 . cs6! . a5 . e6! . cs6 . fs6! . cs6 .",
  "e6! . b5 . cs6! . b5 . e6! . a5 . cs6! . e6 .",
  "fs6! . a5 . d6! . a5 . e6! . d6 . b5! . d6 .",
];
const PING_SHADOW = PING.map((line) =>
  line.replace(/(\d)(!?)/g, (_, octave: string, loud: string) => `${Number(octave) - 1}${loud || ","}`));

// The wooden line: one rhythm a second long, over and over, until nothing else is left.
const WOOD = [
  "b4 . fs4 . . a4 . b4, d5 . a4 . . b4 . fs4,",
  "a4 . fs4 . . e4 . a4, cs5 . a4 . . b4 . a4,",
  "e5 . b4 . . a4 . cs5, b4 . a4 . . cs5 . e4,",
  "d5 . a4 . . fs4 . a4, b4 . fs4 . . d5 . a4,",
];
const wood = (bar: number, lines: Lines, level = 0): Part[] =>
  (["pluck", "chip", "marimba"] as const).map((instrument) => play(instrument, bar, lines, level));

/** The floor drops: a note held high for so many seconds, then an octave down at once, where it is louder. */
const landing = (after: number): Touch => ({
  bend: [[0, 11], [after, 12], [after + 0.12, 0]],
  ride: [[0, -4], [after, -4], [after + 0.12, 0]],
});

export const SCORE: readonly Part[] = [
  // 0 s: the wordmark, inside a note that was struck before the film began. Keys with air around them.
  play("keys", 0, `${rest(11)} ${hold("b3+fs4", 4)}`, -5, { release: 0.18 }),
  play("keys", 1, KEYS_ALONE, 0, { echo: DOTTED, release: 0.22 }),
  play("keys", 1, KEYS_LOW, -1, { release: 0.22 }),
  chords("pad", 1, 1, -7),
  chords("pad", 2, 3, -2.5),
  play("choir", 1, `${rest(12)} ${hold(B_MINOR, 4)}`, 2, { ride: [[0, -30], [0.7, 0]] }),
  chords("choir", 2, 3, 2),
  play("glow", 1.5, hold("a5", 24), 2),
  play("glow", 3, hold("e6", 32), 1),

  // 8 s: the logo springs open and the beat drops in under the same keys. The bass creeps up behind it.
  ...drums(5, 10),
  play("bass", 5, BASS[0], -15),
  play("bass", 6, BASS[1], -12, { to: 0 }),
  play("bass", 7, round(7, 8, BASS)),
  play("keys", 5, KEYS, 0, { echo: DOTTED }),
  chords("pad", 5, 4),
  chords("choir", 5, 4, 1),
  stabs(5, 4, "x..x..x.x..x..x.", -3),
  // 16 s: the answer comes in.
  play("keys", 9, KEYS, -4, { echo: DOTTED }),
  play("keys", 9, KEYS_LOW, 1),
  chords("pad", 9, 4, -3),
  stabs(9, 4, "..x...x...x..x..", -1),
  play("drop", 9, DROP, -6, { echo: SINGLE }),
  play("drop", 11, DROP_OVER_A, -2, { echo: SINGLE }),
  play("drop", 12, DROP, 0, { echo: SINGLE }),
  // 24 s: only drums, bass and two high strings under the type card, then the chords return.
  play("pad", 13, hold("a4+b4", 12), 1),
  play("keys", 13, ". . a4, . . . . . . . . b4 . . . .", -3, { release: 0.25 }),
  stabs(13, 2, "......x.......x."),
  chords("pad", 14, 1, -1),
  play("keys", 14, KEYS[1], -3, { echo: DOTTED }),

  // 28 s: one last backbeat, then the band is cut off and a motor runs down (see AFTER_TAPE).
  play("kick", 15, "X.....x........."),
  ...backbeat(15, "....X..........."),
  play("bass", 15, hold("a1", 8)),
  play("choir", 15, hold(A_NINE, 10), 2),
  play("stab", 15, strike(A_NINE, "x.x.x.x.x.x....."), -1),
  // 30 s: the bass in the dark, with the chords behind a wall and ticks far away.
  play("bass", 16, BASS[3]),
  play("stab", 16, "d4+a4 . . d4+a4 . . d4+b4 . d4+a4 . . d4+a4 . . d4+b4 .", -0.5, { muffled: 1100, release: 0.165 }),
  play("tick", 16, "....x.x.x.x.....", -6, { muffled: 3000 }),
  play("glow", 16.5, hold("d5+a5", 8), 5),

  // 32 s: everything back, with a line of even eighths on top.
  ...drums(17, 15, 0.5),
  play("bass", 17, round(17, 15, BASS), 0.5),
  play("ping", 17, round(17, 15, PING), -2),
  play("ping", 17, round(17, 15, PING_SHADOW), 1),
  stabs(17, 4, "x..x..x.x..x..x.", -3),
  play("drop", 18.875, DROP_KNOCKING, 0, { echo: SINGLE }),
  // 36 s: the line turns a corner and the floor drops an octave.
  play("low", 18, `${rest(14)} ${hold("d1", 16)}`, 2.5, landing(0.4)),
  // 40 s: the chords open up.
  chords("pad", 21, 4, -2),
  chords("choir", 21, 11, 2),
  stabs(21, 4, "x...x...x...x...", -1),
  stabs(21, 11, "..x...x...x...x.", -6, PAIRS),
  play("drop", 22.875, DROP_KNOCKING, 0, { echo: SINGLE }),
  // 48 s: the wooden line for the finished app. The chords make room for it.
  chords("pad", 25, 7, -5),
  stabs(25, 7, "x...x...x...x...", -2.5),
  ...wood(25, round(25, 7, WOOD), 2),
  play("drop", 26.875, DROP_KNOCKING, 0, { echo: SINGLE }),
  play("drop", 30.875, DROP_KNOCKING, 0, { echo: SINGLE }),

  // 62.4 s: the drums walk out, the rest of the band fades, and the wooden line stays to the end.
  play("kick", 32, "X.....x.o"),
  ...backbeat(32, "....X"),
  ...backbeat(32, "............x...", -12),
  play("bass", 32, BASS[3], 0, { to: -8 }),
  play("pad", 32, hold(D_SIX), -5, { ride: [[0, 0], [0.55, 0], [1.9, -12]] }),
  play("choir", 32, hold(D_SIX), 2, { ride: [[0, 0], [0.55, 0], [1.9, -12]] }),
  play("ping", 32, PING[3], -2, { to: -14 }),
  play("ping", 32, PING_SHADOW[3], 1, { to: -13 }),
  ...wood(32, WOOD[3], 1),
  // 64.4 s: a low D lands under the wordmark, and the line drops back as the address arrives.
  ...wood(33, "b4 . fs4 . . a4 . b4, d5 . a4", 1),
  ...wood(33, `${rest(13)} b4, . fs4`, -2),
  ...wood(34, "a4 . fs4 . . e4 . a4, cs5 . a4", -3),
  play("low", 33, hold("d1", 18), 5, landing(0.29)),
];

/** The hand on the fader, over the film. */
export const FADER: Curve = [[0, 0], [66.4, 0], [67.6, -8], [68.1, -40]];

/** The tape slows to two thirds and catches up again, and has lost a sixteenth by the time bar 16 comes. */
export const TAPE_STOP = { from: 29.68, to: 30.43, slowest: 2 / 3 } as const;

/** The motor turns until the band is back, and not a moment longer. */
const MOTOR_OFF: Curve = [[0, 0], [0.735, 0], [0.765, -60]];

/** Played on top once the tape has been stopped: the motor, one voice falling and one climbing. */
export const AFTER_TAPE: readonly Part[] = [
  play("fall", 15, `${rest(11)} ${hold("b1", 6)}`, 0, { ride: MOTOR_OFF }),
  play("climb", 15, `${rest(11)} ${hold("fs4", 8)}`, 0, { ride: MOTOR_OFF }),
];
