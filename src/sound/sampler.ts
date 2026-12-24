/** Plays the score: finds the recording for each note, tunes it, shapes it and lays it on the beat. */
import { seeded } from "../engine/random.ts";
import { decibels, decode, excerpt, RATE, type Clip } from "./clip.ts";
import { attack, bell, fade, glide, hollow, lowpass, mix, repitch, ride, shape } from "./dsp.ts";
import { INSTRUMENTS, type Instrument, type InstrumentName } from "./instruments.ts";
import { BEAT, BEATS_PER_BAR, FIRST_DOWNBEAT, STEPS_PER_BEAT, type Part } from "./score.ts";

/** One note or stroke of a line, before it is given a sound. */
export interface Event {
  /** Sixteenths from the start of the line, and how many it lasts. */
  readonly step: number;
  readonly steps: number;
  /** MIDI number; strokes have none. */
  readonly pitch?: number;
  /** dB against the rest of the line. */
  readonly accent: number;
}

const STEP = BEAT / STEPS_PER_BEAT;
/** dB of a stroke, and of the mark behind a note. */
const STROKES: Readonly<Record<string, number>> = { X: 2, x: 0, o: -9 };
const ACCENTS: Readonly<Record<string, number>> = { "!": 2, ",": -2 };
const SEMITONES: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const NOTE = /^([a-g])(s?)(\d)$/;

const hertz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

/** "b1" is 35, "a4" is 69, "fs4" is 66. */
export function midi(note: string): number {
  const [, letter, sharp, octave] = NOTE.exec(note) ?? [];
  if (!letter) throw new Error(`"${note}" is not a note`);
  return 12 * (Number(octave) + 1) + SEMITONES[letter] + sharp.length;
}

/** Reads a line in the notation of score.ts. */
export function read({ instrument, line }: Pick<Part, "instrument" | "line">): Event[] {
  if (INSTRUMENTS[instrument].strokes) {
    return [...line.replace(/\s/g, "")].flatMap((mark, step) =>
      mark in STROKES ? [{ step, steps: 1, accent: STROKES[mark] }] : []);
  }
  const cells = line.trim().split(/\s+/);
  return cells.flatMap((cell, step) => {
    if (cell === "." || cell === "=") return [];
    let steps = 1;
    while (cells[step + steps] === "=") steps++;
    const accent = ACCENTS[cell.slice(-1)] ?? 0;
    const chord = accent ? cell.slice(0, -1) : cell;
    return chord.split("+").map((note) => ({ step, steps, pitch: midi(note), accent }));
  });
}

/** Film seconds, on the even grid of a tape that never slows down. */
export const secondsAt = (part: Part, step: number): number =>
  FIRST_DOWNBEAT + ((part.bar - 1) * BEATS_PER_BAR + step / STEPS_PER_BEAT) * BEAT;

/** Nobody plays like a machine: each note strays by up to this much. */
const LOOSE = { seconds: 0.002, db: 0.7 };

const recordings = new Map<string, Clip>();

function recording(name: InstrumentName, file: string): Clip {
  const instrument = INSTRUMENTS[name];
  const key = `${name}/${file}`;
  let clip = recordings.get(key);
  if (!clip) {
    clip = repitch(decode(`audio/instruments/${instrument.folder ?? name}/${file}.ogg`), instrument.tune ?? 0);
    shape(clip, instrument);
    recordings.set(key, clip);
  }
  return clip;
}

const nearest = (notes: readonly string[], pitch: number): string =>
  notes.reduce((best, note) => (Math.abs(midi(note) - pitch) < Math.abs(midi(best) - pitch) ? note : best));

/** What makes one playing of an event different from the next. */
interface Turn {
  readonly count: number;
  /** 0 to 1: where the ring falls between its shortest and longest. */
  readonly chance: number;
  readonly cents: number;
}

/** The sound of one event at its length: a note is held as written, a stroke rings out. */
function voice(part: Part, event: Event, { count, chance, cents }: Turn): Clip {
  const name = part.instrument;
  const instrument: Instrument = INSTRUMENTS[name];
  const { notes, strokes = 1, swell = 0, ring, overtones = [] } = instrument;
  const { bend = instrument.scoop, release = instrument.release ?? (ring ? ring[0] / 2 : 0.05) } = part;
  const pitch = event.pitch ?? 0;
  const file = notes ? nearest(notes, pitch) : String(1 + (count % strokes));
  const tuned = repitch(recording(name, file), (notes ? pitch - midi(file) : 0) + cents / 100);
  const sound = bend ? glide(tuned, bend) : tuned;

  const rings = ring ? ring[0] + (ring[1] - ring[0]) * chance : undefined;
  const held = rings ?? (notes ? event.steps * STEP + release : sound.left.length / RATE);
  const clip = excerpt(sound, 0, Math.min(sound.left.length, attack(sound) + Math.round(held * RATE)));
  if (instrument.hollow !== undefined) hollow(clip, hertz(pitch), instrument.hollow);
  for (const { times, db, q } of overtones) bell(clip, { hz: times * hertz(pitch), db, q });
  if (part.muffled) lowpass(clip, part.muffled);
  fade(clip, swell, release);
  if (instrument.strike) ride(clip, instrument.strike);
  if (part.ride) ride(clip, part.ride);
  return clip;
}

/** A sound that fades in has no attack to put on the beat: its start goes there. */
const swells = ({ instrument, ride: fader }: Part): boolean => Boolean(INSTRUMENTS[instrument].swell ?? fader);

/** Where a performance goes: the dry sound, what the kick drum pushes back, and what the hall hears. */
export interface Stems {
  readonly dry: Clip;
  readonly pumped: Clip;
  readonly hall: Clip;
}

export function perform(stems: Stems, score: readonly Part[]): void {
  const random = seeded(2026);
  const stray = (most: number) => (2 * random() - 1) * most;
  const turns = new Map<InstrumentName, number>();
  for (const part of score) {
    const name = part.instrument;
    const { level, pan = 0, spread = 0, lag = 0, late = 0, hall, pumped } = INSTRUMENTS[name];
    const { times = 0, every = 0, fall = 0 } = part.echo ?? {};
    // A wide instrument is two copies, a little flat on the left and a little sharp on the right.
    const sides = spread ? [[-spread / 2, -1, 0], [spread / 2, 1, lag]] : [[0, pan, 0]];
    const events = read(part);
    const last = events[events.length - 1].step;
    for (const event of events) {
      const count = turns.get(name) ?? 0;
      turns.set(name, count + 1);
      const at = secondsAt(part, event.step) + late + stray(LOOSE.seconds);
      const grown = part.to === undefined ? part.level : part.level + (part.to - part.level) * (event.step / last);
      const loud = grown + level + event.accent + stray(LOOSE.db);
      const chance = random();
      for (const [cents, side, behind] of sides) {
        const clip = voice(part, event, { count, chance, cents });
        const lead = (swells(part) ? 0 : attack(clip)) - Math.round(behind * random() * RATE);
        for (let repeat = 0; repeat <= times; repeat++) {
          const start = Math.round((at + repeat * every * BEAT) * RATE) - lead;
          const gain = decibels(loud - repeat * fall);
          const from = repeat === 0 ? side : (repeat % 2 ? 0.7 : -0.7);
          mix(pumped ? stems.pumped : stems.dry, clip, start, gain, from);
          if (hall !== undefined) mix(stems.hall, clip, start, gain * decibels(hall), side * 0.6);
        }
      }
    }
  }
}
