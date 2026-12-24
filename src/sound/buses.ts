/** The two stems, music and effects, each rendered onto its own film-length clip. */
import { decibels, decode, excerpt, FILM_SAMPLES, RATE, reversed, sampleOf, silence, type Clip } from "./clip.ts";
import { attack, convolve, duck, fade, glide, mix, peak, repitch, ride, shape, swell, warp } from "./dsp.ts";
import { EFFECTS, type Effect } from "./effects.ts";
import { RECORDINGS, type Recording } from "./recordings.ts";
import { perform, type Stems } from "./sampler.ts";
import { AFTER_TAPE, FADER, SCORE, TAPE_STOP, type Part } from "./score.ts";

const HALL = "audio/instruments/hall.ogg";

/** One effect, ready to place, and the sample of it that belongs on the frame. */
function render({ sound, take = 1, pitch = 0, bend, lead, length }: Effect): { clip: Clip; mark: number } {
  const recording: Recording = RECORDINGS[sound];
  const { folder = sound, takes, align } = recording;
  const recorded = decode(`audio/effects/${folder}/${1 + ((take - 1) % takes)}.ogg`);
  shape(recorded, recording);
  const tuned = repitch(recording.reversed ? reversed(recorded) : recorded, pitch);
  const whole = bend ? glide(tuned, bend) : tuned;
  const find = align === "swell" ? swell : attack;
  const from = lead === undefined ? 0 : Math.max(0, find(whole) - Math.round(lead * RATE));
  const to = length === undefined ? whole.left.length : from + Math.round(length * RATE);
  const clip = excerpt(whole, from, to);
  fade(clip, lead === undefined ? 0 : lead * 0.6, length === undefined ? 0 : length / 3);
  return { clip, mark: find(whole) - from };
}

export function effectsBus(): Clip {
  const bus = silence(FILM_SAMPLES);
  const wet = silence(FILM_SAMPLES);
  for (const effect of EFFECTS) {
    const { frame, level, pan = 0, hall } = effect;
    const { clip, mark } = render(effect);
    const at = sampleOf(frame) - mark;
    const gain = decibels(level) / peak(clip);
    mix(bus, clip, at, gain, pan);
    if (hall !== undefined) mix(wet, clip, at, gain * decibels(hall), pan / 2);
  }
  mix(bus, convolve(wet, decode(HALL)), 0);
  return bus;
}

/** The tape that the band was recorded on, played with a thumb on the reel: one slow swell down in speed and back. */
function tapeStop(clip: Clip): Clip {
  const { from, to, slowest } = TAPE_STOP;
  let source = 0;
  return warp(clip, clip.left.length, (i) => {
    const at = source;
    const u = (i / RATE - from) / (to - from);
    source += u > 0 && u < 1 ? 1 - (1 - slowest) * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)) : 1;
    return at;
  });
}

function play(score: readonly Part[]): Clip {
  const stems: Stems = { dry: silence(FILM_SAMPLES), pumped: silence(FILM_SAMPLES), hall: silence(FILM_SAMPLES) };
  perform(stems, score);
  const kick: Stems = { dry: silence(FILM_SAMPLES), pumped: silence(0), hall: silence(0) };
  perform(kick, score.filter((part) => part.instrument === "kick"));
  duck(stems.pumped, kick.dry, { depth: 5, threshold: decibels(-24), attack: 0.004, release: 0.09 });
  mix(stems.dry, stems.pumped, 0);
  mix(stems.dry, convolve(stems.hall, decode(HALL)), 0);
  return stems.dry;
}

function band(): Clip {
  const tape = tapeStop(play(SCORE));
  mix(tape, play(AFTER_TAPE), 0);
  return tape;
}

/** The score, or `track` in its place: a finished piece of music that starts with the film. */
export function musicBus(track?: string): Clip {
  const bus = silence(FILM_SAMPLES);
  mix(bus, track ? decode(track) : band(), 0);
  ride(bus, FADER);
  return bus;
}
