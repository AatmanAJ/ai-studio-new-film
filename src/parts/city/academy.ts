/** The brick building on the left: two wings, a lower middle with a curved entrance, and what stands on its roofs. */
import type { Vec2 } from "../../engine/geometry.ts";
import type { Material } from "./materials.ts";
import type { Frame, Solid } from "./solid.ts";

export const LEFT_FLOOR = 0.9;

/** Its near corner on the ground, and its height. */
const CORNER = { x: 29.1, z: -36.6 };
const HEIGHT = 21.1;
/** `a` runs from the near corner along the shaded front, `b` along the sunny one. Both go away from the viewer at 45 degrees. */
const plan: Frame = (a, b, height) => [
  CORNER.x + (a - b) * Math.SQRT1_2, LEFT_FLOOR + height, CORNER.z - (a + b) * Math.SQRT1_2,
];
/** The same for the two fronts themselves: along the front, out of it, and up. */
const shaded: Frame = (along, out, height) => plan(along, -out, height);
const sunny: Frame = (along, out, height) => plan(-out, along, height);

const COPING = { height: 1.1, thickness: 0.6, overhang: 0.3 };
const ROOF = HEIGHT - 0.7;
/** Pale lines in the brickwork: from and to these heights. */
const COURSES: readonly Vec2[] = [[13.2, 13.7], [HEIGHT - 1.7, HEIGHT - 1.1]];

const WINGS: ReadonlyArray<{ readonly a: Vec2; readonly b: Vec2; readonly walls: Material }> = [
  { a: [0, 27.2], b: [0, 44.5], walls: "brick" },
  { a: [26.6, 32.9], b: [30, 44.5], walls: "brick" },
  { a: [58.7, 84.4], b: [-6.4, 36], walls: "oldBrick" },
];
const MIDDLE = { a: [27, 59], b: [1.2, 35] } as const;

/** Boxes on the roof: on which part of the plan, and how high. */
const ON_THE_ROOF: ReadonlyArray<{ readonly a: Vec2; readonly b: Vec2; readonly h: number; readonly rim?: boolean }> = [
  { a: [23.4, 46.6], b: [19.4, 29.9], h: 3.2, rim: true },
  { a: [30.4, 53.8], b: [3.2, 15.2], h: 3.3, rim: true },
  { a: [51.7, 55.6], b: [23, 26.4], h: 1.1 },
  { a: [9.4, 16.2], b: [31, 37.9], h: 1.65 },
  { a: [7.8, 14.4], b: [8.8, 14.6], h: 1.65 },
  { a: [72.5, 78.4], b: [19.4, 24.3], h: 1.8 },
  { a: [69.4, 76.5], b: [2.3, 9], h: 1.85 },
  { a: [73, 75], b: [31, 34], h: 0.25 },
];

export function buildAcademy(solid: Solid): void {
  for (const { a, b, walls } of WINGS) {
    solid.box(plan, a, b, [0, ROOF], walls, "roof");
    for (const course of COURSES) solid.box(plan, grown(a, 0.12), grown(b, 0.12), course, "trim");
    coping(solid, a, b);
  }
  solid.box(plan, MIDDLE.a, MIDDLE.b, [0, ROOF], "brick", "roof");
  solid.box(plan, MIDDLE.a, [0, MIDDLE.b[0]], [HEIGHT - 2.4, HEIGHT], "parapet");
  solid.box(plan, MIDDLE.a, [MIDDLE.b[1] - COPING.thickness, MIDDLE.b[1]], [ROOF, HEIGHT], "parapet");
  for (const { a, b, h, rim } of ON_THE_ROOF) {
    solid.box(plan, a, b, [ROOF, ROOF + h - (rim ? 0.5 : 0)], "parapet", "roof");
    if (rim) edge(solid, a, b, [ROOF + h - 0.5, ROOF + h], 0.4);
  }
  buildSunnyFront(solid);
  buildShadedFront(solid);
}

const grown = ([from, to]: Vec2, by: number): Vec2 => [from - by, to + by];

const coping = (solid: Solid, a: Vec2, b: Vec2): void =>
  edge(solid, grown(a, COPING.overhang), grown(b, COPING.overhang), [HEIGHT - COPING.height, HEIGHT], COPING.thickness);

/** A low wall around a rectangle. */
function edge(solid: Solid, [a0, a1]: Vec2, [b0, b1]: Vec2, height: Vec2, t: number): void {
  solid.box(plan, [a0, a1], [b0, b0 + t], height, "parapet", "roof");
  solid.box(plan, [a0, a1], [b1 - t, b1], height, "parapet", "roof");
  solid.box(plan, [a0, a0 + t], [b0, b1], height, "parapet", "roof");
  solid.box(plan, [a1 - t, a1], [b0, b1], height, "parapet", "roof");
}

interface Window {
  readonly along: Vec2;
  readonly height: Vec2;
  /** Where the bars stand, and at which heights they lie. */
  readonly bars?: readonly number[];
  readonly rails?: readonly number[];
}

/** A pane with a frame around it and bars across it, `out` in front of a wall. */
function glaze(solid: Solid, wall: Frame, { along, height, bars = [], rails = [] }: Window, out: number, width = 0.4): void {
  solid.box(wall, along, [out - 0.3, out], height, "glass");
  const frame: Material = "frame";
  const front: Vec2 = [out - 0.3, out + 0.12];
  for (const at of [...along, ...bars]) solid.box(wall, [at - width / 2, at + width / 2], front, height, frame);
  for (const at of [...height, ...rails]) solid.box(wall, along, front, [at - width / 2, at + width / 2], frame);
}

/** The tall glazed bay in the sunny front, the doors beneath it, and a small window on either side. */
function buildSunnyFront(solid: Solid): void {
  const out = 1.4;
  solid.box(sunny, [15.3, 33.9], [0, out], [4.4, 19], "stone");
  solid.box(sunny, [15, 36.2], [0, 2.1], [18.9, HEIGHT], "stone");
  solid.box(sunny, [17, 32.4], [0, 0.4], [0, 4.4], "dark");
  for (const [from, to] of [[15.3, 17.7], [21, 22], [24.7, 25.3], [27.8, 28.7], [31.8, 33.9]]) {
    solid.box(sunny, [from, to], [0, out], [0, 4.4], "stone");
  }
  glaze(solid, sunny, { along: [17.7, 31.8], height: [7.3, 18.3], bars: [20.2, 23.8, 27.2], rails: [8.9, 14.7] }, out + 0.02);
  glaze(solid, sunny, { along: [4, 10.6], height: [4.4, 8.4], bars: [7.3] }, 0.1);
  glaze(solid, sunny, { along: [39.6, 43], height: [6, 8.8] }, 0.1);
}

/** Around the curve of the entrance: the walls under the canopy, and the canopy itself. */
const PORCH: readonly Vec2[] = [
  [33.8, 3], [33.8, -1.3], [37.3, -2.3], [40.8, -3.2], [44.8, -3.6], [48, -3.6], [51, -3.4], [53.3, -3.1], [53.3, 3],
];
const CANOPY: readonly Vec2[] = [
  [33.2, 4], [33.1, -1.5], [37.2, -3.1], [42.2, -4.2], [47.2, -4.3], [51.5, -4], [56, -3], [56.2, 3],
];
/** The canopy lies on the walls from the first to the second height. */
const CANOPY_HEIGHT: Vec2 = [16.7, 18.3];
/** The sides of the porch that are glass, by the corner they start from. */
const PORCH_GLASS = [1, 2, 3, 4, 5] as const;

function buildShadedFront(solid: Solid): void {
  glaze(solid, shaded, { along: [3, 25.1], height: [5, 7.6], bars: [8.8, 12.4, 13.3, 19, 20.5, 21.3] }, 0.1, 0.45);
  glaze(solid, shaded, { along: [27.8, 33.6], height: [6, 17.2], bars: [30.6], rails: [11.6] }, -1.1);
  solid.box(shaded, [27.8, 33.6], [-1.4, -1.1], [0, 5.4], "dark");

  solid.prism(plan, PORCH, 0, CANOPY_HEIGHT[0], "stone");
  solid.prism(plan, CANOPY, ...CANOPY_HEIGHT, "stone", "roof");
  for (const i of PORCH_GLASS) {
    const [from, to] = [PORCH[i], PORCH[i + 1]];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    glaze(solid, between(from, to), { along: [0.1, length - 0.1], height: [7.9, CANOPY_HEIGHT[0] - 0.3], rails: [12.6] }, 0.08);
    glaze(solid, between(from, to), { along: [0.4, length - 0.4], height: [0.4, 5.2] }, 0.08);
  }
}

/** The side of the porch between two corners as a wall of its own. */
const between = ([a0, b0]: Vec2, [a1, b1]: Vec2): Frame => {
  const length = Math.hypot(a1 - a0, b1 - b0);
  return (along, out, height) => plan(a0 + ((a1 - a0) * along) / length, b0 + ((b1 - b0) * along) / length - out, height);
};
