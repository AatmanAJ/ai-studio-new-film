/** The light round the download tile: green at two corners and yellow at the top, turning slowly clockwise. */
import { SCREEN } from "../../engine/geometry.ts";
import type { Stage } from "../../engine/stage.ts";
import { around, colorsAt, type ColorKeys } from "../../parts/color-wheel.ts";
import { drawTile, tileOutline, type Tile } from "../../parts/tile.ts";

/** Soft copies of the tile's outline, ever wider. Lengths in film pixels, colours clockwise from the right. */
const RIMS = [
  { spread: 4, width: 8, colors: ["#082c11", "#10401f", "#072e12", "#05150d", "#010601", "#001008", "#00370f", "#004311", "#0d2a0d", "#1b2804", "#463101", "#2e300a"] },
  { spread: 16, width: 16, colors: ["#00311c", "#124620", "#08331b", "#00190b", "#000100", "#000b04", "#07351a", "#01481c", "#083515", "#262f07", "#3a3700", "#2d2609"] },
  { spread: 60, width: 60, colors: ["#000000", "#03552d", "#030b03", "#000000", "#000000", "#000000", "#001b0a", "#00472a", "#000500", "#090802", "#523800", "#202202"] },
  { spread: 150, width: 120, colors: ["#000000", "#00380f", "#000000", "#000000", "#000000", "#000000", "#000000", "#002210", "#123400", "#531f00", "#4b4400", "#312900"] },
] as const;

/** What the tile's edge catches of it. */
const EDGE: ColorKeys = [
  [1636, ["#576f2c", "#2f843d", "#399158", "#205434", "#13271a", "#183021", "#327747", "#488b5d", "#4e6b3a", "#827d38", "#b1a249", "#ac952c"]],
  [1646, ["#3b7034", "#339251", "#2b7547", "#16351f", "#09130c", "#0a180f", "#235d33", "#348a53", "#407849", "#5c6e38", "#9b8c3c", "#867a26"]],
  [1650, ["#357933", "#31944c", "#226a38", "#10271b", "#050a06", "#08120a", "#204c2e", "#4b8962", "#3a7e4c", "#526f3d", "#908539", "#76731f"]],
];

/** `turn` in radians; `gain` brightens or dims the light, not the edge. */
export function drawLitTile(stage: Stage, tile: Tile, frame: number, { turn, gain }: { turn: number; gain: number }): void {
  for (const { spread, width, colors } of RIMS) {
    stage.glow({ spread, gain }, (on) =>
      on.stroke(SCREEN, tileOutline(tile), width, { center: [tile.x, tile.y], angle: turn, stops: around(colors) }));
  }
  drawTile(stage, tile, colorsAt(EDGE, frame));
}
