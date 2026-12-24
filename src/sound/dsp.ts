/** The little signal processing a mix needs. Nothing here makes sound; it only shapes recordings. */
import { channels, decibels, RATE, silence, type Clip } from "./clip.ts";

type Coefficients = readonly [b0: number, b1: number, b2: number, a1: number, a2: number];

function biquad(clip: Clip, [b0, b1, b2, a1, a2]: Coefficients): void {
  for (const x of channels(clip)) {
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const input = x[i];
      const output = b0 * input + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = input;
      y2 = y1;
      y1 = output;
      x[i] = output;
    }
  }
}

const pole = (hz: number) => {
  const w = (2 * Math.PI * hz) / RATE;
  return { cos: Math.cos(w), alpha: Math.sin(w) / Math.SQRT2 };
};

const normalise = (b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): Coefficients => [
  b0 / a0,
  b1 / a0,
  b2 / a0,
  a1 / a0,
  a2 / a0,
];

/** Second-order Butterworth filters (Robert Bristow-Johnson's cookbook). */
export function highpass(clip: Clip, hz: number): void {
  const { cos, alpha } = pole(hz);
  biquad(clip, normalise((1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alpha, -2 * cos, 1 - alpha));
}

export function lowpass(clip: Clip, hz: number): void {
  const { cos, alpha } = pole(hz);
  biquad(clip, normalise((1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, -2 * cos, 1 - alpha));
}

/** A bell curve: `db` more or less around `hz`. */
export interface Bell {
  readonly hz: number;
  readonly db: number;
  readonly q: number;
}

export function bell(clip: Clip, { hz, db, q }: Bell): void {
  const a = 10 ** (db / 40);
  const w = (2 * Math.PI * hz) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  biquad(clip, normalise(1 + alpha * a, -2 * cos, 1 - alpha * a, 1 + alpha / a, -2 * cos, 1 - alpha / a));
}

/** What an instrument or a recording passes through, in this order. */
export interface Tone {
  readonly highpass?: number;
  readonly lowpass?: number;
  readonly bells?: readonly Bell[];
}

export function shape(clip: Clip, { highpass: low, lowpass: high, bells = [] }: Tone): void {
  if (low) highpass(clip, low);
  if (high) lowpass(clip, high);
  for (const each of bells) bell(clip, each);
}

/** Reads `clip` along any path through its own time: `sourceAt` gives the source sample for each sample out. */
export function warp(clip: Clip, length: number, sourceAt: (sample: number) => number): Clip {
  const out = silence(length);
  const last = clip.left.length - 2;
  for (let i = 0; i < length; i++) {
    const at = sourceAt(i);
    const k = Math.floor(at);
    if (k < 0 || k > last) continue;
    for (const [c, x] of channels(clip).entries()) channels(out)[c][i] = x[k] + (x[k + 1] - x[k]) * (at - k);
  }
  return out;
}

const speedOf = (semitones: number): number => 2 ** (semitones / 12);

/** Varispeed, like tape: pitch and length change together. */
export function repitch(clip: Clip, semitones: number): Clip {
  if (semitones === 0) return clip;
  const speed = speedOf(semitones);
  return warp(clip, Math.floor((clip.left.length - 1) / speed), (i) => i * speed);
}

/** Points of a curve over time, joined by straight lines. */
export type Curve = readonly (readonly [seconds: number, value: number])[];

/** Reads a curve sample by sample, from its start. */
function follow(points: Curve): (sample: number) => number {
  let k = 0;
  return (sample) => {
    const t = sample / RATE;
    while (k < points.length - 2 && t >= points[k + 1][0]) k++;
    const [t0, from] = points[k];
    const [t1, to] = points[Math.min(k + 1, points.length - 1)];
    const u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    return from + (to - from) * u;
  };
}

/** Varispeed that moves: `bend` is in semitones over the clip's own time. A scoop starts below its note and rises to 0. */
export function glide(clip: Clip, bend: Curve): Clip {
  const semitones = follow(bend);
  let source = 0;
  return warp(clip, clip.left.length, (i) => {
    const at = source;
    source += speedOf(semitones(i));
    return at;
  });
}

/** Raised-cosine fades at both ends, in seconds. */
export function fade(clip: Clip, into: number, out: number): void {
  const head = Math.min(clip.left.length, Math.round(into * RATE));
  const tail = Math.min(clip.left.length, Math.round(out * RATE));
  for (const x of channels(clip)) {
    for (let i = 0; i < head; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / head);
    for (let i = 0; i < tail; i++) x[x.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / tail);
  }
}

export const peak = (clip: Clip): number =>
  channels(clip).reduce((most, x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), most), 0);

export function scale(clip: Clip, gain: number): void {
  for (const x of channels(clip)) for (let i = 0; i < x.length; i++) x[i] *= gain;
}

/** Index of the transient: the first sample within 20 dB of the peak. This is what lands on the frame. */
export function attack(clip: Clip): number {
  const threshold = peak(clip) * decibels(-20);
  return clip.left.findIndex((v, i) => Math.abs(v) >= threshold || Math.abs(clip.right[i]) >= threshold);
}

/** Index of the loudest 10 ms: where a swish passes the listener. */
export function swell(clip: Clip): number {
  const window = 0.01 * RATE;
  let best = 0;
  let loudest = 0;
  let energy = 0;
  for (let i = 0; i < clip.left.length; i++) {
    energy += clip.left[i] ** 2 + clip.right[i] ** 2;
    if (i >= window) energy -= clip.left[i - window] ** 2 + clip.right[i - window] ** 2;
    if (energy > loudest) {
      loudest = energy;
      best = i - window / 2;
    }
  }
  return Math.max(0, best);
}

/** Adds `clip` into `bus`, starting at sample `at`. `pan` runs from -1 (left) to 1 (right). */
export function mix(bus: Clip, clip: Clip, at: number, gain = 1, pan = 0): void {
  const gains = [gain * Math.min(1, 1 - pan), gain * Math.min(1, 1 + pan)];
  for (const [c, x] of channels(clip).entries()) {
    const y = channels(bus)[c];
    const last = Math.min(x.length, y.length - at);
    for (let i = Math.max(0, -at); i < last; i++) y[at + i] += x[i] * gains[c];
  }
}

/** A fader move, in dB. */
export function ride(clip: Clip, fader: Curve): void {
  const db = follow(fader);
  for (let i = 0; i < clip.left.length; i++) {
    const gain = decibels(db(i));
    clip.left[i] *= gain;
    clip.right[i] *= gain;
  }
}

/**
 * Turns a narrow pulse wave of pitch `hz` towards a square one: a copy half a period late and upside down takes out the
 * even overtones and leaves the odd ones, which is what makes a synthesizer bass sound hollow.
 */
export function hollow(clip: Clip, hz: number, db: number): void {
  const late = RATE / hz / 2;
  const whole = Math.floor(late);
  const part = late - whole;
  const gain = decibels(db);
  for (const x of channels(clip)) {
    for (let i = x.length - 1; i > whole; i--) x[i] -= gain * (x[i - whole] * (1 - part) + x[i - whole - 1] * part);
  }
}

export interface Duck {
  /** Reduction in dB while the key is present, and the key level (linear) that counts as present. */
  readonly depth: number;
  readonly threshold: number;
  readonly attack: number;
  readonly release: number;
}

/** Makes room for `key` by easing `clip` down while it sounds. */
export function duck(clip: Clip, key: Clip, { depth, threshold, attack: into, release }: Duck): void {
  const step = (seconds: number) => 1 - Math.exp(-1 / (seconds * RATE));
  const down = step(into);
  const up = step(release);
  const follow = step(0.005);
  let level = 0;
  let amount = 0;
  for (let i = 0; i < clip.left.length; i++) {
    const v = key.left[i] + key.right[i];
    level += ((v * v) / 4 - level) * follow;
    const target = Math.sqrt(level) > threshold ? 1 : 0;
    amount += (target - amount) * (target > amount ? down : up);
    const gain = decibels(-depth * amount);
    clip.left[i] *= gain;
    clip.right[i] *= gain;
  }
}

/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array, inverse: boolean): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / size;
    const [stepRe, stepIm] = [Math.cos(angle), Math.sin(angle)];
    for (let start = 0; start < n; start += size) {
      let wr = 1;
      let wi = 0;
      for (let k = start; k < start + size / 2; k++) {
        const m = k + size / 2;
        const tr = re[m] * wr - im[m] * wi;
        const ti = re[m] * wi + im[m] * wr;
        re[m] = re[k] - tr;
        im[m] = im[k] - ti;
        re[k] += tr;
        im[k] += ti;
        [wr, wi] = [wr * stepRe - wi * stepIm, wr * stepIm + wi * stepRe];
      }
    }
  }
}

/** Plays `clip` in the room that `impulse` was recorded in. */
export function convolve(clip: Clip, impulse: Clip): Clip {
  const length = clip.left.length;
  const size = 2 ** Math.ceil(Math.log2(length + impulse.left.length));
  const out = silence(length);
  for (const [c, x] of channels(clip).entries()) {
    // One complex transform does both: the signal is the real part, the room the imaginary part.
    const re = new Float64Array(size);
    const im = new Float64Array(size);
    re.set(x);
    im.set(channels(impulse)[c]);
    fft(re, im, false);
    const outRe = new Float64Array(size);
    const outIm = new Float64Array(size);
    for (let k = 0; k < size; k++) {
      const j = (size - k) % size;
      const [ar, ai] = [(re[k] + re[j]) / 2, (im[k] - im[j]) / 2];
      const [br, bi] = [(im[k] + im[j]) / 2, (re[j] - re[k]) / 2];
      outRe[k] = ar * br - ai * bi;
      outIm[k] = ar * bi + ai * br;
    }
    fft(outRe, outIm, true);
    const y = channels(out)[c];
    for (let i = 0; i < length; i++) y[i] = outRe[i] / size;
  }
  return out;
}

/** Integrated loudness in LUFS (ITU-R BS.1770-4: K-weighting, 400 ms blocks, two gates). */
export function loudness(clip: Clip): number {
  const weighted: Clip = { left: clip.left.slice(), right: clip.right.slice() };
  biquad(weighted, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]);
  biquad(weighted, [1, -2, 1, -1.99004745483398, 0.99007225036621]);
  const block = 0.4 * RATE;
  const hop = block / 4;
  const powers: number[] = [];
  for (let start = 0; start + block <= clip.left.length; start += hop) {
    let sum = 0;
    for (const x of channels(weighted)) for (let i = start; i < start + block; i++) sum += x[i] * x[i];
    powers.push(sum / block);
  }
  const lufs = (power: number) => -0.691 + 10 * Math.log10(power);
  const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const audible = powers.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(audible)) - 10;
  return lufs(mean(audible.filter((p) => lufs(p) > gate)));
}

/** A look-ahead limiter: the gain is already down when the peak arrives, then recovers over `release`. */
export function limit(clip: Clip, ceiling: number, lookahead = 0.004, release = 0.09): void {
  const ahead = Math.round(lookahead * RATE);
  const n = clip.left.length;
  const needed = new Float32Array(n + ahead).fill(1);
  for (let i = 0; i < n; i++) {
    const v = Math.max(Math.abs(clip.left[i]), Math.abs(clip.right[i]));
    if (v > ceiling) needed[i] = ceiling / v;
  }
  // The lowest gain needed within the look-ahead window, then a moving average of the same length to round the corners.
  const window: number[] = [];
  const held = new Float32Array(n + ahead);
  const recover = Math.exp(-1 / (release * RATE));
  let gain = 1;
  for (let i = n + ahead - 1; i >= 0; i--) {
    while (window.length > 0 && needed[window[window.length - 1]] >= needed[i]) window.pop();
    window.push(i);
    if (window[0] >= i + ahead) window.shift();
    held[i] = needed[window[0]];
  }
  for (let i = 0; i < held.length; i++) {
    gain = Math.min(held[i], 1 - (1 - gain) * recover);
    held[i] = gain;
  }
  let sum = ahead * held[0];
  const history = new Float32Array(ahead).fill(held[0]);
  for (let i = 0; i < n; i++) {
    sum += held[i] - history[i % ahead];
    history[i % ahead] = held[i];
    clip.left[i] *= sum / ahead;
    clip.right[i] *= sum / ahead;
  }
}
