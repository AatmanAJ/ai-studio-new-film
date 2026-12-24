/** The round open-air theatre in the middle, on an island of its own. */
import type { Vec2, Vec3 } from "../../engine/geometry.ts";
import type { Material } from "./materials.ts";
import { add, WORLD, type Frame, type Solid } from "./solid.ts";

export const ARENA_FLOOR = 3.7;

const ISLAND = { x: 99.1, z: 0, radius: 43.1 };
const KERB = { width: 2.3, height: 0.8 };
const PAVEMENT: readonly Vec2[] = [
  [71, 3], [74.5, 12.5], [77.5, 17.5], [84, 24], [92, 28.6], [98.5, 30], [106, 28.6], [113, 23.5], [120, 14.6], [128.5, 5.5], [131, 0], [110, -8], [85, -8],
];

/** The middle of the seats, and the stands that go round it but for an opening towards the viewer. */
const MIDDLE = { x: 99.1, z: -14 };
const OPENING: Vec2 = [0.55, 0.58];
const SEGMENTS = 96;
const WALL = 31;
const LIP_FROM = 11.3;
/** The outline of the rounded rim on top of the wall, from the outside over the top to the inside: distance from the middle and height. */
const LIP: readonly Vec2[] = [
  [31, 11.3], [32.6, 11.45], [33.1, 11.8], [33.3, 12.5], [33.2, 13.3], [32.8, 13.9], [32, 14.25], [31.1, 14.25], [30.4, 14], [30.1, 13.4], [30.1, 12.2], [30.4, 11.7], [30.9, 11.6],
];
const LIP_TOP = 14.25;
/** The rim climbs this much on its way to the back. */
const CLIMB = 1.6;
const ROWS = 12;
const ROW = { depth: 0.95, height: 0.55 };
const TOP_ROW: Vec2 = [30.9, 10.4];
/** Under the seats there is room to walk. */
const UNDER = 4.4;
/** The front of the rim is not as far out as the circle would have it. */
const FLATTEN = 0.12;

/** A point of the stands: distance from the middle, height, and angle from the viewer's side. */
const round = (r: number, height: number, angle: number): Vec3 => {
  const forward = Math.cos(angle);
  const depth = forward > 0 ? 1 - (FLATTEN * height) / LIP_TOP : 1;
  const climb = height > LIP_FROM ? (CLIMB * (1 - forward)) / 2 : 0;
  return [MIDDLE.x + r * Math.sin(angle), ARENA_FLOOR + height + climb, MIDDLE.z + r * forward * depth];
};
/** The same as a wall to hang windows on: `along` is an angle. */
const outside: Frame = (angle, out, height) => round(WALL + out, height, angle);
const angleAt = (x: number): number => Math.asin((x - MIDDLE.x) / WALL);

/** Panes in the outer wall, from and to these x. */
const PANES: readonly Vec2[] = [
  [68.5, 70.8], [71.6, 74.7], [75.3, 76.8], [77.3, 79.4], [79.9, 81.1], [118.1, 120.4], [120.8, 126.5], [128.1, 129.9],
];
const PANE_HEIGHT: Vec2 = [7.8, 10.35];
/** Stairs between the blocks of seats. */
const STAIRS = [Math.PI - 0.49, Math.PI, Math.PI + 0.49] as const;

/** The upper edge of a row of seats, counted from the top. */
const row = (i: number): Vec2 => [TOP_ROW[0] - i * ROW.depth, TOP_ROW[1] - i * ROW.height];

/** The spot on the seats behind a point of the floor plan. */
export const onTheSeats = (x: number, z: number): number => {
  const out = Math.hypot(x - MIDDLE.x, z - MIDDLE.z);
  return ARENA_FLOOR + row(Math.min(ROWS, Math.max(0, Math.floor((TOP_ROW[0] - out) / ROW.depth))))[1];
};

export function buildArena(solid: Solid): void {
  buildIsland(solid);
  buildStands(solid);
  buildStage(solid);
  for (const [from, to] of PANES) {
    const [a, b] = [angleAt(from), angleAt(to)];
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      solid.box(outside, [a + ((b - a) * i) / steps, a + ((b - a) * (i + 1)) / steps], [0, 0.06], PANE_HEIGHT, "glass");
    }
  }
  // A flag above the back row, and two lamps on the rim.
  solid.bar("metal", [104.5, 14, -40], [104.5, 23.2, -40], 0.14);
  solid.sheet("flag", [0, 0.8, 1.6, 2.4, 3.1].map((x, i): Vec3[] => {
    const sway = 0.25 * Math.sin(i * 1.7);
    return [[104.4 + x, 23.1 + sway, -39.8 + sway], [104.4 + x, 21.2 + sway, -39.8 - sway]];
  }));
  for (const angle of [-0.94, -0.72]) solid.bar("mauve", round(33.4, 11.7, angle), round(33.4, 13, angle), 0.2);
}

function buildIsland(solid: Solid): void {
  const { x, z, radius } = ISLAND;
  const ring = (r: number): Vec2[] => Array.from({ length: SEGMENTS }, (_, i) => {
    const turn = (2 * Math.PI * i) / SEGMENTS;
    return [x + r * Math.cos(turn), z + r * Math.sin(turn)];
  });
  solid.prism(WORLD, ring(radius - 0.25), 0, ARENA_FLOOR - KERB.height, "wall");
  solid.prism(WORLD, ring(radius), ARENA_FLOOR - KERB.height, ARENA_FLOOR - 0.05, "kerb");
  solid.prism(WORLD, ring(radius - KERB.width), ARENA_FLOOR - KERB.height, ARENA_FLOOR, "islandGrass");
  solid.prism(WORLD, PAVEMENT, ARENA_FLOOR, ARENA_FLOOR + 0.06, "kerb", "pavement");
}

function buildStands(solid: Solid): void {
  const [from, to] = [OPENING[0], 2 * Math.PI - OPENING[1]];
  const angles = Array.from({ length: SEGMENTS + 1 }, (_, i) => from + ((to - from) * i) / SEGMENTS);
  /** A line in the cross-section, taken round. */
  const turned = (material: Material, a: Vec2, b: Vec2): void =>
    solid.sheet(material, angles.map((angle) => [round(...a, angle), round(...b, angle)]));

  turned("concrete", [WALL, 0], [WALL, LIP_FROM]);
  solid.sheet("concrete", angles.map((angle) => LIP.map(([r, height]) => round(r, height, angle))));
  turned("parapet", [WALL - 0.1, LIP_TOP - 2], TOP_ROW);
  for (let i = 0; i < ROWS; i++) {
    const [[outer, height], [inner, below]] = [row(i), row(i + 1)];
    turned("seats", [outer, height], [inner, height]);
    turned("seats", [inner, height], [inner, below]);
  }
  turned("dark", [row(ROWS)[0], UNDER], [WALL - 1.6, UNDER]);

  // The cut ends, seen from the opening.
  for (const angle of [from, to]) {
    const face = (material: Material, r0: number, r1: number, h0: number, h1: number): void =>
      solid.quad(material, round(r0, h0, angle), round(r1, h0, angle), round(r1, h1, angle), round(r0, h1, angle));
    face("concrete", WALL - 1.6, WALL, 0, LIP_FROM);
    for (let i = 0; i < ROWS; i++) face("seats", row(i + 1)[0], row(i)[0], UNDER, row(i)[1]);
    LIP.slice(1, -1).forEach((_, i) =>
      solid.triangle("concrete", round(...LIP[0], angle), round(...LIP[i + 1], angle), round(...LIP[i + 2], angle)));
  }
  for (const angle of STAIRS) {
    const across: Vec3 = [Math.cos(angle) * 0.65, 0, -Math.sin(angle) * 0.65];
    const back: Vec3 = [-across[0], 0, -across[2]];
    const [top, bottom] = [round(30.6, 10.5, angle), round(18.8, 3.65, angle)];
    solid.quad("concrete", add(top, across), add(top, back), add(bottom, back), add(bottom, across));
  }
  solid.box(WORLD, [76, 122], [-30, -6], [ARENA_FLOOR, ARENA_FLOOR + 4.2], "void");
  // The last blocks of seats, that end in steps beside the stage. Under them it is dark.
  for (const across of ASIDE.x) {
    for (let i = 0; i < ASIDE.steps; i++) {
      const [front, top] = [ASIDE.front - i * ASIDE.depth, ASIDE.under + (i + 1) * ASIDE.rise];
      solid.box(WORLD, across, [front - ASIDE.depth - 0.2, front], [ARENA_FLOOR + ASIDE.under, ARENA_FLOOR + top], "seats");
    }
    solid.box(WORLD, across, [-6, ASIDE.front - 1.5], [ARENA_FLOOR, ARENA_FLOOR + ASIDE.under], "void");
  }
}

const ASIDE = { x: [[80, 87.4], [111.6, 118]] as readonly Vec2[], front: 4, depth: 1.6, under: 2.8, rise: 1.5, steps: 5 };

/** The black box with the screen: its front stands at this z. */
const STAGE = { x: [87.2, 112] as Vec2, front: 9.5, back: 1, height: 16.6, fascia: 12.6 };
const PLATFORM: readonly Vec2[] = [[91, 3], [92, 6], [95.5, 9.6], [100.5, 11.6], [105, 11], [108.2, 8.5], [109.4, 3]];

function buildStage(solid: Solid): void {
  const { x: [left, right], front, back, height, fascia } = STAGE;
  const up = (from: number, to: number): Vec2 => [ARENA_FLOOR + from, ARENA_FLOOR + to];
  // The roof falls away to the back, so that no more than its front shows.
  const side = (z: number, h: number): readonly [Vec3, Vec3] => [[left, ARENA_FLOOR + h, z], [right, ARENA_FLOOR + h, z]];
  const [[a, b], [c, d], [e, f]] = [side(front, fascia), side(front, height), side(back, height - 0.28 * (front - back))];
  solid.quad("slate", a, b, d, c);
  solid.quad("slate", c, d, f, e);
  solid.quad("void", a, b, f, e);
  solid.box(WORLD, [left, left + 1.8], [front - 1.5, front], up(0, fascia), "slate");
  solid.box(WORLD, [right - 2.2, right], [front - 1.5, front], up(0, fascia), "slate");
  solid.box(WORLD, [left, right], [back - 1, back], up(0, fascia), "void");
  solid.box(WORLD, [left, left + 0.4], [back, front], up(0, fascia), "dark");
  solid.box(WORLD, [right - 0.4, right], [back, front], up(0, fascia), "dark");
  solid.prism(WORLD, PLATFORM, ...up(0, 1.6), "slate", "stone");
  solid.box(WORLD, [108, 109.2], [6.6, 7.8], up(1.6, 5), "slate");
}

/** Where the picture on the screen is, for whoever paints it: its left top corner and its size. */
export const SCREEN_PLACE = { x: 93.3, z: STAGE.back + 0.02, top: ARENA_FLOOR + 10.3, width: 11.65, height: 6.9 };
