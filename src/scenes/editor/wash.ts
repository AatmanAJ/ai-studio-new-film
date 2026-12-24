/** The last of the light on the finished app: yellow and green in slanted bands that a soft edge wipes off to the lower left, all but the corner. */
import type { Plane, Vec2 } from "../../engine/geometry.ts";
import { rect } from "../../engine/path.ts";
import { fade } from "../../engine/ramp.ts";
import type { Stage, Stops } from "../../engine/stage.ts";
import { WHITE } from "../../palette.ts";
import { APP } from "../../parts/weather-app.ts";

/** Lengths are in units of the app's screen, along a line from its top left corner that runs down and to the left. */
const along = (distance: number): Vec2 => [-0.6 * distance, 0.8 * distance];

const OPACITY = 0.74;
const FIRST = -120;
const LAST = 520;
/** The bands, at even steps between those two. */
const COLORS = [
  "#ffd600", "#fdec02", "#fbf103", "#fde405", "#f5cb08", "#bfab0d", "#7d9719", "#4c982b", "#30ad3f",
  "#25c653", "#1fd75a", "#1bd958", "#16c54d", "#109c3b", "#0d6b2c", "#114a27", "#214235",
];
const BANDS: Stops = COLORS.map((color, i) => [i / (COLORS.length - 1), color]);

/** From all to nothing. */
const EDGE_WIDTH = 340;

/** `edge` is where the light is half gone; `slide` moves the bands. */
export function drawWash(stage: Stage, screen: Plane, { edge, slide }: { edge: number; slide: number }): void {
  const mask = { from: along(edge - EDGE_WIDTH / 2), to: along(edge + EDGE_WIDTH / 2), stops: fade(WHITE, 0, 1) };
  stage.masked(screen, mask, (on) =>
    on.fill(screen, rect(-1, -1, APP.width + 2, APP.height + 2), { from: along(FIRST + slide), to: along(LAST + slide), stops: BANDS }, OPACITY));
}
