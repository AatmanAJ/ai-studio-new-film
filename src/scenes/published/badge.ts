/** The app's icon: a coral disc with a white banknote that springs up on the tile, turning upright as it grows. */
import { rotated, SCREEN, within } from "../../engine/geometry.ts";
import { circle, roundedRect, type Path } from "../../engine/path.ts";
import type { Paint, Stage } from "../../engine/stage.ts";
import type { Tile } from "../../parts/tile.ts";

/** The disc sits a little up and to the left of the middle of the tile. In tile widths. */
const OFFSET = { x: -0.0136, y: -0.0094 } as const;
/** The radius the badge is drawn at, in film pixels at its largest. */
const RADIUS = 90.4;

/** Along the diagonal of the disc, which turns with it. */
const CORAL: Paint = { from: [-64, -64], to: [64, 64], stops: [[0, "#eb5245"], [1, "#ef7c73"]] };
const PAPER = "#fbfbfb";

/** The see-through part of the note, with a quarter circle of paper left in each corner. */
const PANE: Path = [
  ["M", -26.4, -17.6], ["C", -20.6, -17.6, -15.9, -22.3, -15.9, -28.1],
  ["L", 31.1, -28.1], ["C", 31.1, -22.3, 35.8, -17.6, 41.6, -17.6],
  ["L", 41.6, 2.9], ["C", 35.8, 2.9, 31.1, 7.6, 31.1, 13.4],
  ["L", -15.9, 13.4], ["C", -15.9, 7.6, -20.6, 2.9, -26.4, 2.9],
  ["Z"],
];
/** The front note, and the edges of the one behind it. */
const FRONT: Path = [...roundedRect(-33.6, -35.4, 82.6, 56.2, 6.8), ...PANE, ...circle(7.7, -7.4, 13.4)];
const BEHIND: Path = [
  ["M", -48.5, -22.5], ["L", -41.2, -22.5], ["L", -41.2, 28.1], ["L", 36.1, 28.1], ["L", 36.1, 35.6],
  ["L", -42, 35.6], ["C", -45.6, 35.6, -48.5, 32.7, -48.5, 29.1], ["Z"],
];

/** `radius` in film pixels, `turn` in radians clockwise. */
export function drawBadge(stage: Stage, tile: Tile, radius: number, turn: number): void {
  if (radius <= 0) return;
  const plane = rotated(within(SCREEN, tile.x + OFFSET.x * tile.w, tile.y + OFFSET.y * tile.w, radius / RADIUS), turn);
  stage.fill(plane, circle(0, 0, RADIUS), CORAL);
  stage.fill(plane, FRONT, PAPER, 1, "evenodd");
  stage.fill(plane, BEHIND, PAPER);
}
