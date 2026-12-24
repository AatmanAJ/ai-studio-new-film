/**
 * The recordings behind every effect, in `audio/effects/<name>/1.ogg`, `2.ogg` ... All of them are real and CC0 (see
 * audio/CREDITS.md); nothing is synthesised. Each take is a clean single hit, trimmed to its attack and matched in peak.
 */
import type { Tone } from "./dsp.ts";

export interface Recording extends Tone {
  readonly takes: number;
  /** The folder, when a sound is another one played in a different way. */
  readonly folder?: string;
  /** Played backwards: a ring becomes a swell. */
  readonly reversed?: boolean;
  /** What lands on the frame: the first transient (default) or the loudest moment, for air and swells. */
  readonly align?: "attack" | "swell";
}

export const RECORDINGS = {
  /** A mouse button: take 1 goes down, take 2 comes up. The one click voice of the film. */
  click: { takes: 2 },
  /** Low plastic keys, one hand, dry. */
  key: { takes: 8, highpass: 450, lowpass: 6500 },
  /** Lips: a round little pip. */
  pip: { takes: 6 },
  /** Small bubbles in a glass, then bigger ones. */
  bubble: { takes: 6 },
  blob: { takes: 5 },
  /** Single drops of water. */
  drip: { takes: 5 },
  cork: { takes: 4 },
  /** Pebbles: hollow ones first, dry ones from take 5. */
  pebble: { takes: 8, lowpass: 2800 },
  /** Two tiny stones: the smallest tick there is. */
  tick: { takes: 6 },
  /** A thin wine glass, then thicker ones. */
  glass: { takes: 5 },
  clink: { takes: 6 },
  /** Pinhead chimes far above everything else. */
  glint: { takes: 7 },
  bell: { takes: 2 },
  /** A glass that sings on one note, 608 Hz. */
  chime: { takes: 3 },
  /** Bar chimes, stroked. */
  harp: { takes: 3, align: "swell" },
  bellTree: { folder: "bell-tree", takes: 3 },
  /** The same stroke backwards: glitter that gathers and stops. */
  shimmer: { folder: "bell-tree", takes: 3, reversed: true, align: "swell" },
  /** A big bass drum, struck softly: more air than drum. */
  boom: { takes: 2, lowpass: 160 },
  thump: { takes: 2, lowpass: 900 },
  /** Plastic bricks coming apart, and dominoes. */
  latch: { takes: 3 },
  tile: { takes: 6 },
  /** A water whistle: every chirp falls. Backwards it climbs. */
  chirp: { takes: 4, lowpass: 2600 },
  chirpUp: { folder: "chirp", takes: 4, reversed: true, lowpass: 2600 },
  /** Air: a short rush, a shirt, and surf in an ocean drum. */
  air: { takes: 1, align: "swell" },
  cloth: { takes: 1, align: "swell" },
  surf: { takes: 1, align: "swell" },
  /** A cymbal rolled up with soft mallets. */
  swell: { takes: 2, align: "swell", lowpass: 7000 },
  /** A cymbal's sizzle alone, backwards: it rises and is shut off. */
  hiss: { takes: 1, reversed: true, align: "swell" },
} as const satisfies Record<string, Recording>;

export type SoundName = keyof typeof RECORDINGS;
