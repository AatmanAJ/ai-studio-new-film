/** Smooth randomness in space, for leaves, grass and rock. */
import { smooth } from "../../engine/ease.ts";
import { seeded } from "../../engine/random.ts";

const SIZE = 256;
const deal = seeded(7);
const VALUES = Float32Array.from({ length: SIZE }, deal);
const SHUFFLED = shuffle(Uint8Array.from({ length: SIZE }, (_, i) => i));

function shuffle(cards: Uint8Array): Uint8Array {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(deal() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const corner = (x: number, y: number, z: number): number =>
  VALUES[SHUFFLED[(SHUFFLED[(SHUFFLED[x & 255] + y) & 255] + z) & 255]];

/** A value from 0 to 1 that changes gently over a distance of 1. */
export function noise(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [smooth(x - i), smooth(y - j), smooth(z - k)];
  const along = (b: number, c: number): number => corner(i, b, c) * (1 - u) + corner(i + 1, b, c) * u;
  const across = (c: number): number => along(j, c) * (1 - v) + along(j + 1, c) * v;
  return across(k) * (1 - w) + across(k + 1) * w;
}

/** Noise with finer noise on top: `octaves` layers, each half as large and half as strong. Around 0.5. */
export function rough(x: number, y: number, z: number, octaves = 3): number {
  let [sum, strength, total] = [0, 1, 0];
  for (let i = 0, scale = 1; i < octaves; i++, scale *= 2, strength /= 2) {
    sum += strength * noise(x * scale + 17 * i, y * scale, z * scale);
    total += strength;
  }
  return sum / total;
}
