/** A small black tile with a rocket in rainbow colours, and a bar of coloured light that turns behind it. */
import { rotated, SCREEN, within } from "../engine/geometry.ts";
import { rect } from "../engine/path.ts";
import type { Paint, Stage, Stops } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";
import { drawSymbol } from "./symbols.ts";
import { drawTile, type Tile } from "./tile.ts";

/** The tile's own edge is only a trace of white, which the light behind it brings out. */
const EDGE = [WHITE, WHITE];
const EDGE_STRENGTH = 0.1;

/** The light, on a tile of full size. Its colours are as strong as they are opaque. */
const BAR = { width: 100, length: 238, spread: 37.7 } as const;
const BAR_COLORS: Stops = [
  [0, "#ff001e2a"], [0.2, "#ffa50a4f"], [0.4, "#96ee3099"], [0.6, "#50e26480"], [0.8, "#1383ff42"], [1, "#4150ff47"],
];

/** The size of the rocket's symbol, which sits a hair left of the middle of the tile. */
const ROCKET = { size: 88.3, dx: -0.5 } as const;

/** From the flame at the lower left to the nose at the upper right, on the symbol's own grid. */
const ROCKET_PAINT: Paint = {
  from: [75, -78],
  to: [881, -877],
  stops: [
    [0, "#d1382c"], [0.075, "#d43b28"], [0.125, "#d88825"], [0.175, "#e5b526"], [0.225, "#d8b726"], [0.325, "#b2b427"],
    [0.425, "#7ba843"], [0.525, "#43a250"], [0.575, "#27a054"], [0.625, "#33968f"], [0.675, "#3591ab"], [0.775, "#4882cb"],
    [0.875, "#4a81e3"], [1, "#4b82e7"],
  ],
};

export interface Glow {
  /** The bar's angle in degrees: its red end is on the left at 0, and it turns clockwise. */
  readonly turn: number;
  readonly scale: number;
  readonly gain: number;
}

/** The light covers what is behind the tile like fog, so words fade as they pass under it. */
export function drawTileGlow(stage: Stage, { x, y }: Tile, { turn, scale, gain }: Glow): void {
  const { width, length, spread } = BAR;
  const bar = rotated(within(SCREEN, x, y, scale), (turn * Math.PI) / 180);
  const paint: Paint = { from: [-length / 2, 0], to: [length / 2, 0], stops: BAR_COLORS };
  stage.glow({ spread: spread * scale, gain, covers: true }, (on) => on.fill(bar, rect(-length / 2, -width / 2, length, width), paint));
}

/** `grown` is the size of the rocket, 1 when it is done growing. */
export function drawRocketTile(stage: Stage, tile: Tile, grown: number): void {
  drawTile(stage, tile, EDGE, EDGE_STRENGTH);
  const { size, dx } = ROCKET;
  drawSymbol(stage, SCREEN, "rocket_launch:48px", tile.x + dx * grown, tile.y, size * grown, ROCKET_PAINT);
}
