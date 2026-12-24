/** Trees, pines and the snowy mountain. */
import type { Vec3 } from "../../engine/geometry.ts";
import { clamp, smooth } from "../../engine/ease.ts";
import { seeded } from "../../engine/random.ts";
import type { Material } from "./materials.ts";
import { noise, rough } from "./noise.ts";
import { add, dot, scaled, unit, type Solid } from "./solid.ts";

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

interface Tree {
  /** Middle of the crown, and its half width and half height. */
  readonly crown: Vec3;
  readonly size: readonly [number, number];
  /** Height of the ground under the trunk. Without one no trunk shows. */
  readonly ground?: number;
  readonly material?: Material;
}

const TREES: readonly Tree[] = [
  { crown: [63.4, 13.2, -5], size: [4.8, 5.3], ground: 3.7 },
  { crown: [135.8, 13.6, -3], size: [5.1, 5.6], ground: 3.7 },
  { crown: [29.9, 9.9, -31], size: [4.8, 5.6], ground: 0.9 },
  { crown: [52.4, 9.7, -52], size: [4.4, 5.6], ground: 0.9 },
  { crown: [88.5, 17, -58], size: [4.1, 2.4], material: "bush" },
  { crown: [100.5, 17, -62], size: [3, 2.2], material: "bush" },
  { crown: [124.3, 17.7, -60], size: [4.9, 5], material: "bush" },
  { crown: [135, 14.9, -62], size: [4.6, 5.4], material: "bush" },
  { crown: [134.6, 11.6, -40], size: [2.6, 2.6], material: "bush" },
  { crown: [117.4, 15.6, -66], size: [4.6, 5], material: "bush" },
  { crown: [129.6, 11.6, -64], size: [4.6, 5], material: "bush" },
];

interface Pine {
  readonly foot: Vec3;
  readonly height: number;
  /** Half width at the foot. */
  readonly spread: number;
  /** How it gets thinner on the way up: 1 is a cone, less than that keeps it full for longer. */
  readonly taper: number;
  readonly material: Material;
}

const PINES: readonly Pine[] = [
  { foot: [150.6, 0.9, -84], height: 21.4, spread: 6, taper: 0.85, material: "pine" },
  { foot: [167.4, 0.9, -78], height: 28.4, spread: 7, taper: 0.85, material: "pine" },
  { foot: [180, 0.9, -68], height: 29.7, spread: 7.4, taper: 0.85, material: "pine" },
  { foot: [192.8, 0.9, -56], height: 33.4, spread: 7.4, taper: 0.85, material: "pine" },
  { foot: [201.5, 0.9, -60], height: 22, spread: 6, taper: 0.85, material: "pine" },
  { foot: [97.2, 0.9, -66], height: 28.2, spread: 4.7, taper: 0.4, material: "darkPine" },
  { foot: [104, 0.9, -64], height: 28.6, spread: 4.9, taper: 0.45, material: "darkPine" },
  { foot: [110.9, 0.9, -66], height: 29, spread: 6, taper: 0.6, material: "darkPine" },
];

export function plant(solid: Solid): void {
  TREES.forEach((tree, i) => growTree(solid, tree, i));
  PINES.forEach((pine, i) => growPine(solid, pine, i));
  raiseMountain(solid);
}

/** Lumps on a crown, how far from its middle they sit and how large they are, as shares of its size. */
const LUMPS = { count: 70, out: 0.8, radius: 0.24 };
const CROWN_DETAIL = 48;

/** A crown is the skin around a ball of smaller balls. */
function growTree(solid: Solid, { crown, size: [rx, ry], ground, material = "leaves" }: Tree, seed: number): void {
  const random = seeded(seed + 100);
  const lumps = Array.from({ length: LUMPS.count }, (_, i) => {
    const height = 1 - (2 * (i + 0.5)) / LUMPS.count;
    const turn = i * GOLDEN + random();
    const out = Math.sqrt(1 - height * height);
    return { middle: scaled([out * Math.cos(turn), height, out * Math.sin(turn)], LUMPS.out), radius: LUMPS.radius * (0.8 + 0.4 * random()) };
  });
  const reach = (direction: Vec3): number => lumps.reduce((most, { middle, radius }) => {
    const along = dot(middle, direction);
    const room = radius * radius - dot(middle, middle) + along * along;
    return room > 0 ? Math.max(most, along + Math.sqrt(room)) : most;
  }, 0.86);
  solid.sheet(material, Array.from({ length: 2 * CROWN_DETAIL }, (_, i) => Array.from({ length: CROWN_DETAIL + 1 }, (_, j): Vec3 => {
    const [turn, tilt] = [(Math.PI * i) / CROWN_DETAIL, (Math.PI * j) / CROWN_DETAIL];
    const direction: Vec3 = [Math.sin(tilt) * Math.cos(turn), Math.cos(tilt), Math.sin(tilt) * Math.sin(turn)];
    const [x, y, z] = scaled(direction, 9);
    const r = reach(direction) * (0.97 + 0.12 * (noise(x + seed * 9, y, z) - 0.5));
    return add(crown, [direction[0] * r * rx, direction[1] * r * ry, direction[2] * r * rx]);
  })), true);
  if (ground !== undefined) solid.bar("trunk", [crown[0] + 0.4, ground, crown[2]], [crown[0], crown[1], crown[2]], 0.5, 0.35, 8);
}

const TIERS = 10;
/** The outline of a branch: how far along it, how wide it is there, and how much it hangs. The tip turns up again. */
const BRANCH = [[0, 0.15, 0], [0.3, 0.44, 0.06], [0.6, 0.52, 0.2], [0.85, 0.33, 0.36], [1, 0.02, 0.4]] as const;

/** A pine is a trunk with storeys of drooping branches, each a leaf with a raised middle. */
function growPine(solid: Solid, { foot, height, spread, taper, material }: Pine, seed: number): void {
  const random = seeded(seed + 200);
  solid.bar(material, foot, add(foot, [0, height, 0]), spread * 0.6, 0.05, 10);
  for (let tier = 0; tier < TIERS; tier++) {
    const share = tier / TIERS;
    const radius = 1.2 * spread * (1 - share) ** taper + 0.4;
    const base = foot[1] + height * (0.12 + 0.86 * share);
    const branches = tier < TIERS - 2 ? 9 : 6;
    for (let i = 0; i < branches; i++) {
      const turn = (2 * Math.PI * (i + 0.8 * random())) / branches + tier * GOLDEN;
      const [length, lift] = [radius * (0.8 + 0.35 * random()), 0.8 * (random() - 0.5)];
      const [ahead, aside] = [[Math.cos(turn), Math.sin(turn)], [-Math.sin(turn), Math.cos(turn)]];
      solid.sheet(material, BRANCH.map(([along, wide, hang]) => [-1, -0.5, 0, 0.5, 1].map((across): Vec3 => {
        const [out, off] = [length * along, length * wide * across];
        const droop = length * (hang * 1.5 + 0.35 * wide * across * across);
        return [foot[0] + ahead[0] * out + aside[0] * off, base + lift + 0.35 * length - droop, foot[2] + ahead[1] * out + aside[1] * off];
      })));
    }
  }
}

const PEAK = { x: 155.8, z: -135, foot: 0.9 };
/** The slopes seen from the front: distance from the peak and height, to the left and to the right. */
const LEFT_SLOPE = [
  [0, 33.4], [3.5, 32.3], [5.5, 30.1], [9.5, 29.3], [12.5, 28.9], [14.5, 27.3], [17.5, 25.2], [22.5, 21.9], [25.5, 19.7], [31.5, 14], [37.5, 9.2], [44, 1.8], [50, -5],
] as const;
const RIGHT_SLOPE = [
  [0, 33.4], [4.5, 31.7], [6.5, 29.4], [8.5, 27], [13.5, 24.8], [19.5, 22], [24.5, 19.3], [27.5, 17.7], [31.5, 12.9], [35.5, 8.6], [40.5, 3.9], [44.5, 1.2], [50, -1],
] as const;
const RIDGES = 17;

const slope = (profile: ReadonlyArray<readonly [number, number]>, r: number): number => {
  const i = Math.max(1, profile.findIndex(([at]) => at >= r));
  const [[r0, h0], [r1, h1]] = [profile[i - 1], profile[i]];
  return h0 + ((h1 - h0) * (r - r0)) / (r1 - r0);
};

function raiseMountain(solid: Solid): void {
  const [turns, steps] = [260, 90];
  solid.sheet("mountain", Array.from({ length: turns }, (_, i) => {
    const turn = (2 * Math.PI * i) / turns;
    const right = smooth((1 + Math.cos(turn)) / 2);
    return Array.from({ length: steps + 1 }, (_, j): Vec3 => {
      const r = 50 * (j / steps);
      const height = slope(LEFT_SLOPE, r) * (1 - right) + slope(RIGHT_SLOPE, r) * right;
      const [x, z] = [PEAK.x + r * Math.cos(turn), PEAK.z + r * Math.sin(turn)];
      // Gullies run down the flanks from below the snow, and wander a little.
      const gully = Math.sin(turn * RIDGES + 3 * noise(x / 16, 3, z / 16));
      const carve = 2.7 * smooth(clamp((r - 12) / 24)) * (gully - 0.4 * gully * gully);
      const crags = (rough(x / 3.2, 1, z / 3.2) - 0.5) * (height > 14 ? 1.8 : 1.2);
      return [x, PEAK.foot + height + carve + crags, z];
    });
  }), true);
  // Bare trees in the snow: a thicket on the left shoulder, and a tall one on the right.
  const random = seeded(31);
  for (const { x, height, z, size, count, apart } of BARE_TREES) {
    for (let i = 0; i < count; i++) {
      const foot: Vec3 = [x + apart * (random() - 0.5), PEAK.foot + height, z];
      branch(solid, foot, [0.2 * (random() - 0.5), 1, 0], size * (0.8 + 0.4 * random()), 4, random);
    }
  }
}

const BARE_TREES = [
  { x: 146.4, z: -131, height: 28.6, size: 2.5, count: 5, apart: 6 },
  { x: 168.3, z: -128, height: 24, size: 1.9, count: 2, apart: 5 },
  { x: 170.6, z: -122, height: 22.6, size: 3.3, count: 2, apart: 1.5 },
] as const;

/** A twig that forks into thinner ones, `depth` times over. */
function branch(solid: Solid, from: Vec3, direction: Vec3, length: number, depth: number, random: () => number): void {
  const to = add(from, scaled(unit(direction), length));
  solid.bar("twig", from, to, 0.024 * depth, 0.024 * (depth - 1) + 0.01, 4);
  if (depth === 1) return;
  for (let i = 0; i < 3; i++) {
    const turned: Vec3 = [direction[0] + 2.4 * (random() - 0.5), direction[1] + 0.5 * (random() - 0.4), direction[2] + random() - 0.5];
    branch(solid, to, turned, length * 0.62, depth - 1, random);
  }
}
