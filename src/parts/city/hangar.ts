/** The white hall on the right with its round roof and sliding doors. */
import type { Vec2, Vec3 } from "../../engine/geometry.ts";
import type { Material } from "./materials.ts";
import type { Frame, Solid } from "./solid.ts";

export const RIGHT_FLOOR = 0.9;

/** The left end of the front, and the ways along the front and into the hall. */
const CORNER: Vec2 = [137.1, -57.95];
const ALONG: Vec2 = [0.7844, 0.6203];
const INTO: Vec2 = [0.673, -0.74];
const LENGTH = 69.16;
const DEPTH = 14;
/** How far the floor runs on behind the doors, into the dark. */
const ROOM = 20;

/** `along` the front, `into` the hall, and up. */
const hall: Frame = (along, into, height) => [
  CORNER[0] + along * ALONG[0] + into * INTO[0], RIGHT_FLOOR + height, CORNER[1] + along * ALONG[1] + into * INTO[1],
];
export const HANGAR_FRONT = hall;

/** The edge of the front, from the left foot over the roof: how far along (as a share) and how high. */
const ARCH: readonly Vec2[] = [
  [0, 0], [0, 6], [0, 11.7], [0.011, 13], [0.061, 14.5], [0.14, 16.2], [0.223, 17.7], [0.323, 18.95], [0.437, 19.8], [0.508, 19.85],
  [0.579, 19.5], [0.65, 18.95], [0.719, 18.2], [0.79, 17.3], [0.861, 16.2], [0.93, 15.05], [0.975, 14.1], [1, 13.4], [1, 11.9], [1, 7.1], [1, 5.2], [1, 0],
];
/** Rows of the edge that are painted blue on the side wall: the light strip in the roof, and the band. */
const PAINTED = [17, 19] as const;
/** The edge is rounded: how far the shell stands out beyond the front, and how far in that is reached. */
const ROUNDING = 1.5;

/** The front reaches a little way under the shell, in strips so narrow that they follow its curve, and no light comes through the seam. */
const OVERLAP = 0.15;
const STRIP = 0.4;

const DOOR = { height: 10.85, from: 8.8, to: 56.9, into: 2.8, thickness: 1.9 };
const GROOVE = { from: 58.9, to: 60.6, height: 13.9 };
const LEFT_DOOR: Vec2 = [8.6, 18.2];
const RIGHT_DOOR: Vec2 = [43.2, 57.5];
const BAND: Vec2 = [5.2, 7.1];

const heightAt = (along: number): number => {
  const share = along / LENGTH;
  const i = Math.max(3, ARCH.findIndex(([a]) => a >= share));
  const [[a0, h0], [a1, h1]] = [ARCH[i - 1], ARCH[i]];
  return h0 + (h1 - h0) * Math.max(0, (share - a0) / (a1 - a0));
};

export function buildHangar(solid: Solid): void {
  buildShell(solid);
  const wall = (from: number, to: number, under: number): void => {
    const steps = Math.ceil((to - from) / STRIP);
    for (let i = 0; i < steps; i++) {
      const [a, b] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps];
      solid.quad("hangar", hall(a, 0, under), hall(b, 0, under), hall(b, 0, heightAt(b) + OVERLAP), hall(a, 0, heightAt(a) + OVERLAP));
    }
  };
  wall(0, DOOR.from, 0);
  wall(DOOR.from, DOOR.to, DOOR.height);
  wall(DOOR.to, GROOVE.from, 0);
  wall(GROOVE.from, GROOVE.to, GROOVE.height);
  wall(GROOVE.to, LENGTH, 0);

  // The reveals of the opening and the groove, then the doors behind them.
  solid.box(hall, [DOOR.from - 0.3, DOOR.from], [0.02, 6], [0, DOOR.height], "door");
  solid.box(hall, [DOOR.from, DOOR.to], [0.02, 6], [DOOR.height, DOOR.height + 0.3], "door");
  solid.box(hall, [GROOVE.from - 0.3, GROOVE.from], [0.02, 1.8], [0, GROOVE.height], "door");
  solid.box(hall, [GROOVE.from, GROOVE.to], [1.8, 2], [0, GROOVE.height], "door");
  for (const door of [LEFT_DOOR, RIGHT_DOOR]) {
    solid.box(hall, door, [DOOR.into, DOOR.into + DOOR.thickness], [0, DOOR.height], "door");
  }
  // Dark walls and a dark ceiling inside. The lawn goes on into the dark.
  const near = DOOR.into + DOOR.thickness;
  solid.quad("indoors", hall(1, 0, 0.03), hall(LENGTH - 1, 0, 0.03), hall(LENGTH - 1, ROOM, 0.03), hall(1, ROOM, 0.03));
  solid.quad("void", hall(0, ROOM, 0), hall(LENGTH, ROOM, 0), hall(LENGTH, ROOM, 12), hall(0, ROOM, 12));
  solid.quad("void", hall(0, near, DOOR.height), hall(LENGTH, near, DOOR.height), hall(LENGTH, ROOM, 12), hall(0, ROOM, 12));
  for (const end of [0.5, LENGTH - 0.5]) solid.quad("void", hall(end, near, 0), hall(end, ROOM, 0), hall(end, ROOM, 12), hall(end, near, 12));

  solid.box(hall, [0.9, 7.1], [-0.05, 0], BAND, "stripe");
  solid.box(hall, [GROOVE.to + 0.3, 68.4], [-0.05, 0], BAND, "stripe");
}

/** Roof and side walls in one piece, with a rounded edge towards the front. */
function buildShell(solid: Solid): void {
  const points = ARCH.map(([share, height]): Vec2 => [share * LENGTH, height]);
  const steps = [0, 0.1, 0.25, 0.5, 0.75, 1];
  const rows = points.map((_, i): Vec3[] => {
    const [out, up] = outwards(points, i);
    const at = (into: number, by: number): Vec3 => hall(points[i][0] + out * by, into, points[i][1] + up * by);
    return [...steps.map((t) => at(t * ROUNDING, ROUNDING * Math.sqrt(1 - (1 - t) ** 2))), at(DEPTH, ROUNDING)];
  });
  const paint = (row: number, column: number): Material =>
    column >= 3 && (PAINTED as readonly number[]).includes(row) ? "stripe" : "hangar";
  solid.sheet(paint, rows);
}

/** Square to the edge at one of its points. */
function outwards(points: readonly Vec2[], i: number): Vec2 {
  const [before, after] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
  const [a, b] = [after[0] - before[0], after[1] - before[1]];
  const length = Math.hypot(a, b);
  return [-b / length, a / length];
}
