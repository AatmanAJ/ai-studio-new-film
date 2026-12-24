/**
 * Takes the picture of the miniature city: rays through a camera with no perspective, one soft sun, an open sky, and light
 * that bounces once. The same model always gives the same picture, because the rays follow a fixed pattern.
 */
import { clamp } from "../../engine/ease.ts";
import type { Vec3 } from "../../engine/geometry.ts";
import { RayTree } from "./bvh.ts";
import { HORIZON, LEAN, LEVEL, PITCH, PIVOT, UPRIGHT } from "./camera.ts";
import { SURFACES, type Surface, type Tint } from "./materials.ts";
import { cross, unit, type Solid } from "./solid.ts";

/** Towards the sun, and how wide it is. A wide sun has soft shadows. */
const SUN: Vec3 = unit([-0.84, 0.36, 0.42]);
const SUN_RADIUS = 0.14;
const SUNLIGHT: Tint = [1.28, 1.16, 0.95];
/** The sky is a lamp overhead and dim at its edge, so that roofs are bright and walls in the shade are not. */
const ZENITH: Tint = [1.33, 1.4, 1.42];
const SKYLINE: Tint = [0.29, 0.35, 0.43];
/** What comes up from the blue floor. */
const FLOOR: Tint = [0.2, 0.28, 0.37];
/** The light that a surface seen by another one is taken to stand in, as a share of the open sky. */
const SECOND_HAND = 0.42;
const FAR = 400;
const LIFT = 2e-3;

/** Rays in the pattern, and the side of the square of samples that shares it out. */
const TILE = 8;
const RAYS = TILE * TILE;
/** Samples per pixel along each side. */
const FINE = 2;

/** Shadows on the floor are only drawn in front of this depth, and are whole after the second: behind is open sky. */
const FLOOR_SHADOW = [-60, -35] as const;
/** The floor is all but a backdrop: it takes no shadow from the sun, and is only darker where something is this near. */
const FLOOR_REACH = 6;
const FLOOR_SHADE = 0.7;

/** A part of the picture in units, and pixels for each unit. */
export interface View {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly density: number;
  /** How far the camera has swung round; see `seen`. */
  readonly swing?: number;
}

export interface Picture {
  readonly width: number;
  readonly height: number;
  /** RGBA, not premultiplied. Where nothing stands it is clear but for the shadow on the floor. */
  readonly data: Uint8ClampedArray;
}

interface Light {
  readonly columns: number;
  readonly rows: number;
  /** Light that falls on each sample, and for the floor what is left of it in the shade. */
  readonly fall: Float32Array;
  readonly tint: Float32Array;
  readonly normal: Float32Array;
  /** How far along its ray each sample lies. */
  readonly depth: Float32Array;
  readonly solid: Uint8Array;
}

export function photograph(model: Solid, view: View): Picture {
  const light = expose(model, view);
  const step = 1 / (view.density * FINE);
  smooth(light, step, true, view.swing);
  smooth(light, step, false, view.swing);
  return develop(light);
}

/** The place in the row and column order that spreads neighbours furthest apart (a Bayer matrix). */
const spread = (x: number, y: number): number => {
  let at = 0;
  for (let bit = 0, side = TILE; side > 1; bit++, side /= 2) at = at * 4 + ((((x ^ y) >> bit) & 1) * 2 + ((y >> bit) & 1));
  return at;
};

/** The bits of a number mirrored behind the point: 1, 2, 3 become 0.5, 0.25, 0.75. */
const mirrored = (i: number): number => {
  let [value, part] = [0, 0.5];
  for (let rest = i; rest > 0; rest >>= 1, part /= 2) if (rest & 1) value += part;
  return value;
};

/** Directions for each ray of the pattern: over the half of space above a surface, and within the disc of the sun. */
const SKY_RAYS = Array.from({ length: RAYS }, (_, i) => {
  const [height, turn] = [(i + 0.5) / RAYS, 2 * Math.PI * mirrored(i)];
  const out = Math.sqrt(height);
  return [out * Math.cos(turn), out * Math.sin(turn), Math.sqrt(1 - height)] as const;
});
const SUN_ACROSS = unit(cross(SUN, [0, 1, 0]));
const SUN_UP = cross(SUN_ACROSS, SUN);
const SUN_RAYS = Array.from({ length: RAYS }, (_, i): Vec3 => {
  const [out, turn] = [SUN_RADIUS * Math.sqrt((i + 0.5) / RAYS), 2 * Math.PI * mirrored(i) + 1];
  const [a, b] = [out * Math.cos(turn), out * Math.sin(turn)];
  return unit([
    SUN[0] + a * SUN_ACROSS[0] + b * SUN_UP[0], SUN[1] + a * SUN_ACROSS[1] + b * SUN_UP[1], SUN[2] + a * SUN_ACROSS[2] + b * SUN_UP[2],
  ]);
});

const tintAt = (surface: Surface, x: number, y: number, z: number): Tint =>
  typeof surface.tint === "function" ? surface.tint(x, y, z) : surface.tint;

/** Sends one ray through every sample and gathers the light where it lands. */
function expose(model: Solid, { left, top, width, height, density, swing = 0 }: View): Light {
  const tree = new RayTree(model.corners);
  const surfaces = model.materials.map((name): Surface => SURFACES[name]);
  const { normals } = model;
  const columns = Math.round(width * density) * FINE;
  const rows = Math.round(height * density) * FINE;
  const light: Light = {
    columns, rows,
    fall: new Float32Array(columns * rows * 3), tint: new Float32Array(columns * rows * 3),
    normal: new Float32Array(columns * rows * 3), depth: new Float32Array(columns * rows), solid: new Uint8Array(columns * rows),
  };
  const step = 1 / (density * FINE);

  const start = -FAR;
  for (let row = 0, i = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++, i++) {
      const pivot = left + (column + 0.5) * step;
      const down = top + (row + 0.5) * step - HORIZON - swing * LEAN * (pivot - LEVEL);
      const pattern = spread(column % TILE, row % TILE);
      const from = pivot - swing * (start - PIVOT);
      if (tree.hit(from, -UPRIGHT * down - PITCH * start, PITCH * down - UPRIGHT * start, -swing, -PITCH, -UPRIGHT, 2 * FAR, false)) {
        const along = start + tree.distance;
        const x = pivot - swing * (along - PIVOT);
        const [y, z] = [-UPRIGHT * down - PITCH * along, PITCH * down - UPRIGHT * along];
        const t = tree.triangle;
        light.tint.set(tintAt(surfaces[t], x, y, z), i * 3);
        const normal = facing(normals, t, tree.u, tree.v);
        gather(tree, surfaces, normals, light.fall, i * 3, x, y, z, normal, pattern);
        const through = surfaces[t].through ?? 0;
        for (let k = 0; k < 3; k++) light.fall[i * 3 + k] += through * SUNLIGHT[k];
        light.normal.set(normal, i * 3);
        light.depth[i] = along;
        light.solid[i] = 1;
        continue;
      }
      const [along, z] = [-down * (UPRIGHT / PITCH), down / PITCH];
      const shade = clamp((z - FLOOR_SHADOW[0]) / (FLOOR_SHADOW[1] - FLOOR_SHADOW[0]));
      if (shade > 0) {
        const [p, q, r] = SKY_RAYS[pattern];
        const covered = tree.hit(pivot - swing * (along - PIVOT), LIFT, z, p, r, q, FLOOR_REACH, true);
        light.fall.fill(covered ? 1 - shade * FLOOR_SHADE : 1, i * 3, i * 3 + 3);
      } else light.fall.fill(1, i * 3, i * 3 + 3);
      light.normal[i * 3 + 1] = 1;
      light.depth[i] = along;
    }
  }
  return light;
}

/** The normal at a point of a triangle, turned towards the camera. */
function facing(normals: readonly number[], t: number, u: number, v: number): Vec3 {
  const at = t * 9;
  const part = (k: number): number => normals[at + k] * (1 - u - v) + normals[at + 3 + k] * u + normals[at + 6 + k] * v;
  const normal = unit([part(0), part(1), part(2)]);
  return normal[1] * PITCH + normal[2] * UPRIGHT < 0 ? [-normal[0], -normal[1], -normal[2]] : normal;
}

/** Light from the sky in a direction, and from the floor below it. */
function open(y: number, k: number): number {
  if (y < 0) return FLOOR[k];
  return SKYLINE[k] + (ZENITH[k] - SKYLINE[k]) * y;
}

/** One ray to the sun and one into the open, from a point with a normal. */
function gather(
  tree: RayTree, surfaces: readonly Surface[], normals: readonly number[], fall: Float32Array, at: number,
  x: number, y: number, z: number, normal: Vec3, pattern: number,
): void {
  const [nx, ny, nz] = normal;
  const [ox, oy, oz] = [x + nx * LIFT, y + ny * LIFT, z + nz * LIFT];
  const sun = SUN_RAYS[pattern];
  const height = sun[0] * nx + sun[1] * ny + sun[2] * nz;
  if (height > 0 && !tree.hit(ox, oy, oz, sun[0], sun[1], sun[2], FAR, true)) {
    for (let k = 0; k < 3; k++) fall[at + k] = height * SUNLIGHT[k];
  }
  // A frame around the normal (Duff and others, 2017).
  const sign = nz >= 0 ? 1 : -1;
  const a = -1 / (sign + nz);
  const b = nx * ny * a;
  const [p, q, r] = SKY_RAYS[pattern];
  const dx = p * (1 + sign * nx * nx * a) + q * b + r * nx;
  const dy = p * sign * b + q * (sign + ny * ny * a) + r * ny;
  const dz = -p * sign * nx - q * ny + r * nz;
  if (!tree.hit(ox, oy, oz, dx, dy, dz, FAR, false)) {
    for (let k = 0; k < 3; k++) fall[at + k] += open(dy, k);
    return;
  }
  const { distance, triangle } = tree;
  const near = tintAt(surfaces[triangle], ox + dx * distance, oy + dy * distance, oz + dz * distance);
  const lit = Math.max(0, normals[triangle * 9] * SUN[0] + normals[triangle * 9 + 1] * SUN[1] + normals[triangle * 9 + 2] * SUN[2]);
  for (let k = 0; k < 3; k++) fall[at + k] += near[k] * SECOND_HAND * (ZENITH[k] + lit * SUNLIGHT[k]);
}

/** Neighbours further than this off a sample's own surface belong to another one. */
const SAME_SURFACE = 0.35;

/** Averages the light over one run of the ray pattern, across or down, but not over the edge of a surface. */
function smooth({ columns, rows, fall, normal, depth, solid }: Light, step: number, across: boolean, swing = 0): void {
  const reach = TILE / 2;
  const [stride, length] = across ? [1, columns] : [columns, rows];
  const before = fall.slice();
  for (let i = 0; i < columns * rows; i++) {
    const at = across ? i % columns : Math.floor(i / columns);
    const n = i * 3;
    const [nx, ny, nz] = [normal[n], normal[n + 1], normal[n + 2]];
    // What the distance to a neighbour's surface gains with each sample along the run, and with its depth.
    const slide = step * (across ? nx : PITCH * nz - UPRIGHT * ny);
    const sink = -swing * nx - PITCH * ny - UPRIGHT * nz;
    let [red, green, blue, weight] = [0, 0, 0, 0];
    for (let d = Math.max(-reach, -at); d <= Math.min(reach, length - 1 - at); d++) {
      const j = i + d * stride;
      const m = j * 3;
      if (solid[i] !== solid[j]) continue;
      if (nx * normal[m] + ny * normal[m + 1] + nz * normal[m + 2] < 0.75) continue;
      if (Math.abs(d * slide + (depth[j] - depth[i]) * sink) > SAME_SURFACE) continue;
      const share = Math.abs(d) === reach ? 0.5 : 1;
      red += before[m] * share;
      green += before[m + 1] * share;
      blue += before[m + 2] * share;
      weight += share;
    }
    fall[n] = red / weight;
    fall[n + 1] = green / weight;
    fall[n + 2] = blue / weight;
  }
}

const encoded = (v: number): number => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Joins the samples into pixels. */
function develop({ columns, rows, fall, tint, solid }: Light): Picture {
  const [width, height] = [columns / FINE, rows / FINE];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const colour = [0, 0, 0];
      let cover = 0;
      for (let s = 0; s < FINE * FINE; s++) {
        const i = (y * FINE + Math.floor(s / FINE)) * columns + x * FINE + (s % FINE);
        if (solid[i]) {
          for (let k = 0; k < 3; k++) colour[k] += encoded(Math.min(1, tint[i * 3 + k] * fall[i * 3 + k]));
          cover++;
          // The floor itself is not in the picture, so its shadow is a thin black veil.
        } else cover += 1 - encoded(fall[i * 3 + 1]) / 255;
      }
      const p = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) data[p + k] = cover > 0 ? colour[k] / cover : 0;
      data[p + 3] = (255 * cover) / (FINE * FINE);
    }
  }
  return { width, height, data };
}
