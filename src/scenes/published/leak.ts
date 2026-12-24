/** The light that leaks out from behind the tile: green and yellow while the tracer pulls away, then red as the tile is left behind. */
import { SCREEN } from "../../engine/geometry.ts";
import type { Stage } from "../../engine/stage.ts";
import { around, colorsAt, type ColorKeys } from "../../parts/color-wheel.ts";
import { tileOutline, type Tile } from "../../parts/tile.ts";

/** Colours at even steps clockwise round the tile, the first a twelfth of a half turn past the right, on a few frames. */
const LEAKS: ColorKeys = [
  [964, Array<string>(12).fill("#000000")],
  [970, ["#121001", "#07140d", "#020e06", "#050505", "#000002", "#000704", "#000000", "#0a1402", "#160f02", "#100c00", "#121200", "#0c1009"]],
  [980, ["#112b09", "#054017", "#021a0a", "#020204", "#000000", "#000500", "#000000", "#083d0a", "#1d2801", "#352300", "#372b00", "#311d00"]],
  [985, ["#124618", "#0c5a29", "#0b150b", "#020002", "#020000", "#000202", "#000600", "#05551c", "#184114", "#2e2400", "#4d3b00", "#362901"]],
  [990, ["#126d28", "#0d6027", "#020902", "#000000", "#0b0005", "#000000", "#000000", "#096320", "#0f6e1e", "#233306", "#5c4200", "#263a0a"]],
  [995, ["#117f32", "#022509", "#050002", "#140409", "#621612", "#250709", "#080000", "#05220b", "#14782d", "#0c4c17", "#1c2f01", "#105d2c"]],
  [998, ["#001e09", "#000202", "#40140e", "#651814", "#782502", "#9e2714", "#3b130d", "#000000", "#002202", "#053f0f", "#064717", "#0a4019"]],
  [1000, ["#000205", "#18090e", "#802710", "#611e04", "#742502", "#a73207", "#a83017", "#221009", "#000000", "#001a02", "#07370d", "#031204"]],
  [1003, ["#591811", "#84250d", "#802309", "#4d140c", "#2a0908", "#932409", "#000000", "#000000", "#000000", "#0d0001", "#000000", "#17000b"]],
];
const FIRST_ANGLE = Math.PI / 12;

/** A close rim of light and a wide one. In film pixels. */
const RIMS = [
  { spread: 12, width: 12, gain: 0.375 },
  { spread: 50, width: 40, gain: 0.33 },
] as const;

export function drawLeak(stage: Stage, tile: Tile, frame: number): void {
  const colors = colorsAt(LEAKS, frame);
  for (const { spread, width, gain } of RIMS) {
    stage.glow({ spread, gain }, (on) =>
      on.stroke(SCREEN, tileOutline(tile), width, { center: [tile.x, tile.y], angle: FIRST_ANGLE, stops: around(colors) }));
  }
}
