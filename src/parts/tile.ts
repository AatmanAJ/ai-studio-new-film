/** The dark app tile in the middle of the publishing and installing shots: black, with a thin edge that catches the light. */
import { SCREEN } from "../engine/geometry.ts";
import { roundedRect, type Path } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { BLACK } from "../palette.ts";
import { around } from "./color-wheel.ts";

/** A square tile by its centre and the width of the middle of its edge, in film pixels. */
export interface Tile {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

/** In tile widths. */
const CORNER = 0.2235;
const EDGE = 0.0047;

export const tileOutline = ({ x, y, w }: Tile): Path => roundedRect(x - w / 2, y - w / 2, w, w, CORNER * w);

/** `edge` lists the colours of the edge clockwise from the right. */
export function drawTile(stage: Stage, tile: Tile, edge: readonly string[], strength = 1): void {
  const outline = tileOutline(tile);
  stage.fill(SCREEN, outline, BLACK);
  stage.stroke(SCREEN, outline, EDGE * tile.w, { center: [tile.x, tile.y], angle: 0, stops: around(edge) }, strength);
}
