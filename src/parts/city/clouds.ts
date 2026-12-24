/** The clouds over the miniature city and the rain beneath them. They swell while the city stands still. */
import { clamp, lerp } from "../../engine/ease.ts";
import { within, type Plane, type Vec2, type Vec3 } from "../../engine/geometry.ts";
import type { Path } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import { sample, type Keys } from "../../engine/track.ts";
import { HORIZON, LEAN, LEVEL, UPRIGHT } from "./camera.ts";
import { photograph, type Picture } from "./render.ts";
import { Solid } from "./solid.ts";

/** The balls that a cloud is moulded from: middle and radii as shares of its width, counted from its top left corner. */
const BALLS: ReadonlyArray<{ readonly at: Vec3; readonly size: Vec3 }> = [
  { at: [0.3, 0.37, -0.137], size: [0.264, 0.219, 0.154] },
  { at: [0.59, 0.246, -0.232], size: [0.192, 0.175, 0.243] },
  { at: [0.75, 0.407, -0.106], size: [0.24, 0.158, 0.179] },
  { at: [0.31, 0.463, 0.017], size: [0.233, 0.095, 0.118] },
  { at: [0.35, 0.398, -0.047], size: [0.246, 0.121, 0.149] },
];
/** How softly the balls run into each other, as a share of the width. */
const MELT = 0.033;
const HEART: Vec3 = [0.47, 0.38, -0.12];
const DETAIL = 72;
/** The size of the sheet that a cloud is photographed on, with some room around it. */
const SHEET = { width: 1.04, height: 0.625, margin: 0.02 };
/** A cloud is photographed at the size of the largest one, in units. */
const LIFE_SIZE = 43;

/** Below zero inside the cloud, above zero outside. */
function outside([x, y, z]: Vec3): number {
  let sum = 0;
  for (const { at, size } of BALLS) {
    const off = Math.hypot((x - at[0]) / size[0], (y - at[1]) / size[1], (z - at[2]) / size[2]) - 1;
    sum += Math.exp((-off * Math.min(...size)) / MELT);
  }
  return -MELT * Math.log(sum);
}

/** The cloud's skin, found by coming in from far away in every direction. */
function mould(): Solid {
  const solid = new Solid();
  const down = -HORIZON / UPRIGHT;
  const skin = (tilt: number, turn: number): Vec3 => {
    const way: Vec3 = [Math.sin(tilt) * Math.cos(turn), -Math.cos(tilt), Math.sin(tilt) * Math.sin(turn)];
    const at = (r: number): Vec3 => [HEART[0] + way[0] * r, HEART[1] + way[1] * r, HEART[2] + way[2] * r];
    let r = 0.6;
    for (let step = 0; step < 60 && outside(at(r)) > 1e-4; step++) r -= Math.max(1e-3, 0.6 * outside(at(r)));
    const [x, y, z] = at(r);
    return [x * LIFE_SIZE, (-y * LIFE_SIZE) / UPRIGHT - down, z * LIFE_SIZE];
  };
  solid.sheet("cloud", Array.from({ length: 2 * DETAIL }, (_, i) =>
    Array.from({ length: DETAIL + 1 }, (_, j) => skin((Math.PI * j) / DETAIL, (Math.PI * i) / DETAIL))), true);
  return solid;
}

export const photographCloud = (density: number): Picture => photograph(mould(), {
  left: -SHEET.margin * LIFE_SIZE, top: -SHEET.margin * LIFE_SIZE, width: SHEET.width * LIFE_SIZE, height: SHEET.height * LIFE_SIZE, density,
});

interface Cloud {
  /** Middle and foot, in units: to begin with, and once it is full-grown. */
  readonly x: Vec2;
  readonly foot: Vec2;
  /** Width to begin with, and height as a share of the width. */
  readonly width: number;
  readonly tall: number;
  /** How far behind the pivot of the camera it hangs. */
  readonly behind: number;
}

const CLOUDS: readonly Cloud[] = [
  { x: [44.4, 45.9], foot: [270, 271.7], width: 27.4, tall: 0.685, behind: 103 },
  { x: [126.6, 128.1], foot: [261.1, 263.7], width: 31, tall: 0.605, behind: 131 },
  { x: [192.9, 194.6], foot: [259.5, 260.9], width: 27.4, tall: 0.53, behind: 158 },
  { x: [103.6, 103.2], foot: [287.9, 290.2], width: 24.4, tall: 0.615, behind: -118 },
];
/** How much the clouds have grown so many frames after the app started. */
const GROWTH: Keys = [[8, 1.08], [18, 1], [20, 1], [26, 1.055], [32, 1.085], [37, 1.165], [41, 1.23], [47, 1.35], [52, 1.4]];
const GROWN = GROWTH[GROWTH.length - 1][1] - 1;

/** `picture` is a photograph of the cloud. The plane is the picture of the city, in units; for `swing` see `seen`. */
export function drawClouds(stage: Stage, plane: Plane, picture: CanvasImageSource, time: number, swing: number): void {
  const growth = sample(GROWTH, time);
  const age = (growth - 1) / GROWN;
  for (const { x, foot, width, tall, behind } of CLOUDS) {
    const w = width * growth;
    const h = (w * tall * SHEET.height) / (SHEET.height - 2 * SHEET.margin);
    const below = (h * SHEET.margin) / SHEET.height;
    const left = lerp(x[0], x[1], age) + behind * swing - (w * SHEET.width) / 2;
    stage.image(plane, picture, left, lerp(foot[0], foot[1], age) + below - h, w * SHEET.width, h);
  }
}

/** Middle of each drop and its height, in units. One shower for each cloud. */
const SHOWERS: ReadonlyArray<ReadonlyArray<readonly [x: number, y: number, size: number]>> = [[
  [37.5, 277.7, 2.3], [44.7, 275.6, 2.5], [52.8, 278, 2.3], [41.3, 281.5, 2.7], [48.1, 281.2, 2.9], [37.6, 284.3, 1.8], [44.6, 285.1, 1.9],
  [39.3, 271.7, 0.9], [49.5, 273.6, 1.2], [53.2, 269.8, 1.1], [51.9, 285.1, 1.2], [40.1, 288.4, 1.5],
], [
  [118.3, 269, 2.5], [125.9, 267, 2.5], [132.1, 266.2, 2.5], [121.4, 272.8, 3], [128.3, 273.4, 2.8], [135.9, 268.9, 2.2], [117.2, 275.9, 2.1],
  [124.9, 276, 1.6], [134.3, 273.7, 1.5], [122.4, 280.6, 1.7], [125.6, 270.7, 0.9], [120.6, 262.8, 0.8], [136.7, 261.8, 1.1], [125.4, 283.2, 0.6],
], [
  [184.6, 266, 2.2], [191, 263.7, 2.2], [191, 266.6, 2.1], [196.4, 263.1, 1.9], [187.6, 268.7, 2], [195.6, 268.4, 2], [192.9, 270.2, 1.5],
  [184.4, 271, 1.7], [189.7, 271.7, 1.8], [186.8, 260.7, 0.9], [199.1, 265.4, 1.2],
], [
  [91.9, 293.6, 1.9], [95.5, 296.6, 1.7], [98.5, 298, 0.9], [108, 299.2, 0.8],
]];
/** Size of the drops and how far they have come down, in units, so many frames after the app started. */
const SWELLING: Keys = [[10, 0.35], [21, 0.65], [30, 1.05], [45, 1.2]];
const FALL: Keys = [[12, -1.8], [21, -1.6], [30, -0.8], [39, -1], [46, 1], [52, 0.6], [65, -0.3]];
/** The rain hangs this much further back than its cloud. */
const RAIN_BEHIND = 25;

/** A drop of height 1 around the origin. */
const DROP: Path = [["M", 0, -0.5], ["C", 0.1, -0.3, 0.34, -0.08, 0.34, 0.16], ["C", 0.34, 0.36, 0.2, 0.5, 0, 0.5], ["C", -0.2, 0.5, -0.34, 0.36, -0.34, 0.16], ["C", -0.34, -0.08, -0.1, -0.3, 0, -0.5], ["Z"]];
const DROP_LIGHT = { from: [-0.3, -0.3], to: [0.25, 0.45], stops: [[0, "#7f9fb9"], [0.4, "#bad3e5"], [0.75, "#eef6fb"], [1, "#93b1c9"]] } as const;

export function drawRain(stage: Stage, plane: Plane, time: number, swing: number): void {
  const swelling = sample(SWELLING, time);
  const fall = sample(FALL, time);
  SHOWERS.forEach((drops, i) => {
    for (const [x, y, size] of drops) {
      const across = x + (CLOUDS[i].behind + RAIN_BEHIND) * swing;
      const drop = within(plane, across, y + fall + swing * LEAN * (across - LEVEL), size * swelling);
      stage.fill(drop, DROP, DROP_LIGHT, clamp(0.35 + size * 0.35));
      stage.stroke(drop, DROP, 0.09, "#64859f", 0.5);
    }
  });
}
