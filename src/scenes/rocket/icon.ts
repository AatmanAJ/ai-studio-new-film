/** The rocket on the tile, which draws itself in: hull and fins first, then the flame. */
import { rotated, within, SCREEN } from "../../engine/geometry.ts";
import type { Command, Path } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import { flattened, trimmed } from "../../engine/trim.ts";

/** Which part of a line is drawn, as fractions of its length. */
export type Span = readonly [from: number, to: number];

export interface RocketState {
  /** The centre of the drawing on the screen, and its size: 1 is the size it settles at. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** The outline of hull and fins together. */
  readonly outline: Span;
  /** The pieces of hull between the fins, which start from both ends: how much is still missing in the middle. */
  readonly left: Span;
  readonly right: Span;
  readonly flame: Span;
}

const WHITE_LINE = "#d6d6d6";
const LINE = 9.223;

/*
 * Drawn lying down: the nose to the right, one unit to the film pixel. `side` is -1 for the half that ends up on the
 * left once the rocket points up and to the right, 1 for the other.
 */
const NOSE = [81.376, 0] as const;
const TAIL = [-17.567, 16.614] as const;
/** Where the fins leave the hull, as a fraction of its length from the tail. */
const FIN = 0.3256;

const hull = (side: number): Path => [
  ["M", TAIL[0], side * TAIL[1]],
  ["C", 1.955, side * 28.138, 53.544, side * 33.793, ...NOSE],
];
const HULLS = { left: hull(-1), right: hull(1) };

const OUTLINE: Path = [
  ...trimmed(HULLS.left, FIN, 1),
  ...flattened(trimmed(HULLS.right, FIN, 1)).reverse().map(([x, y]): Command => ["L", x, y]),
  ["L", 5.438, 42.635], ["Q", 4.586, 43.87, 3.086, 43.87], ["L", -27.461, 43.866],
  ["L", TAIL[0], TAIL[1]], ["L", TAIL[0], -TAIL[1]],
  ["L", -27.461, -43.866], ["L", 3.086, -43.87], ["Q", 4.586, -43.87, 5.438, -42.635],
  ["Z"],
];

/** A drop that hangs a little off the axis. */
const FLAME: Path = [
  ["M", -35.37, -1.046],
  ["C", -35.37, -8.026, -42.196, -14.692, -47.917, -14.692], ["C", -58.939, -14.692, -66.461, -7.135, -75.727, -1.046],
  ["C", -66.461, 5.043, -58.939, 12.6, -47.917, 12.6], ["C", -42.196, 12.6, -35.37, 5.934, -35.37, -1.046],
  ["Z"],
];

export function drawRocket(stage: Stage, { x, y, size, outline, left, right, flame }: RocketState): void {
  const plane = rotated(within(SCREEN, x, y, size), -Math.PI / 4);
  const lines = [
    trimmed(OUTLINE, ...outline),
    ...([["left", left], ["right", right]] as const).flatMap(([side, [from, to]]) => {
      const strut = trimmed(HULLS[side], 0, FIN);
      return from >= to ? [strut] : [trimmed(strut, 0, from), trimmed(strut, to, 1)];
    }),
    trimmed(FLAME, ...flame),
  ];
  for (const path of lines) stage.stroke(plane, path, LINE, WHITE_LINE, 1, "butt", "miter");
}
