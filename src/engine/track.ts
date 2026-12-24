/**
 * Keyframed channels. A track file maps a channel name to `[frame, value]` pairs; values in
 * between are linear, which is exact because fast moves are keyed on every frame they need.
 */
export type Keys = ReadonlyArray<readonly [frame: number, value: number]>;
/** As it comes from JSON, where a pair is just a list of numbers. */
export type TrackData = Readonly<Record<string, ReadonlyArray<readonly number[]>>>;

export function sample(keys: Keys, frame: number): number {
  if (frame <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (frame >= last[0]) return last[1];
  let lo = 0;
  let hi = keys.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (keys[mid][0] <= frame) lo = mid;
    else hi = mid;
  }
  const [f0, v0] = keys[lo];
  const [f1, v1] = keys[hi];
  return v0 + ((v1 - v0) * (frame - f0)) / (f1 - f0);
}

/** The value of the last key at or before `frame`: for colours, states and other hard switches. */
export function hold<T>(keys: ReadonlyArray<readonly [number, T]>, frame: number): T {
  let value = keys[0][1];
  for (const [f, v] of keys) {
    if (f > frame) break;
    value = v;
  }
  return value;
}

export class Tracks {
  readonly #channels: Readonly<Record<string, Keys>>;

  constructor(data: TrackData) {
    this.#channels = data as unknown as Record<string, Keys>;
  }

  at(channel: string, frame: number): number {
    return sample(this.#keys(channel), frame);
  }

  /** The frame of a channel's first key: when the thing it moves comes in. */
  start(channel: string): number {
    return this.#keys(channel)[0][0];
  }

  /** Read `prefix.key` for every key, e.g. a whole camera pose. */
  group<K extends string>(prefix: string, keys: readonly K[], frame: number): Record<K, number> {
    return Object.fromEntries(keys.map((k) => [k, this.at(`${prefix}.${k}`, frame)])) as Record<K, number>;
  }

  #keys(channel: string): Keys {
    const keys = this.#channels[channel];
    if (!keys) throw new Error(`unknown track channel "${channel}"`);
    return keys;
  }
}
