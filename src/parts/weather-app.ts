/** The app that the film builds: the weather over a miniature city. */
import type { Plane } from "../engine/geometry.ts";
import { circle, rect, roundedRect } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import type { TextStyle } from "../engine/type.ts";
import { WHITE } from "../palette.ts";
import { drawCity } from "./city/city.ts";
import { drawStatusBar } from "./status-bar.ts";
import { drawSymbol } from "./symbols.ts";

/** The size of the screen. The plane it is drawn on has these units, its origin in the top left corner. */
export const APP = { width: 412, height: 871 } as const;

export interface WeatherAppState {
  /** The number in the middle: 72 to 75. */
  readonly degrees: number;
  /** Film frames since the app started: its clouds swell and its rain falls. */
  readonly time: number;
  /** Colour of the time, signal and battery. Without one there is no status bar. */
  readonly status?: string;
  /** Whether the hole for the camera shows. */
  readonly camera?: boolean;
}

/** Radius of the screen's corners, for whoever cuts it out. */
export const APP_CORNER = 36.8;

const SKY: Paint = {
  from: [0, 0], to: [0, APP.height],
  stops: [
    [0, "#9fc0d8"], [0.36, "#9fc0d8"], [0.44, "#a3c1d8"], [0.52, "#a5c3d8"], [0.56, "#a0c2dc"], [0.615, "#a6c5de"],
    [0.8, "#bbd1de"], [0.826, "#b8cedb"], [0.85, "#afc8d9"], [0.94, "#b1c9d9"], [1, "#b3cad9"],
  ],
};
const INK = "#535a60";
const CAMERA = { x: 206, y: 30.4, r: 12, color: "#262626" };

const SEARCH = { x: 27, y: 91.2, w: 359, h: 60.2, fill: 0.6, edge: 0.45 };
const UNITS = { x: 127.6, y: 736.9, w: 156.9, h: 71.1, fill: 0.3, edge: 0.45 };
const KNOB = { x: 206.5, y: 748.7, w: 67.2, h: 48.6 };

interface Line extends TextStyle {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

const MIDDLE = APP.width / 2;
const LINES: readonly Line[] = [
  { text: "Mountain view", x: 77.6, y: 128.25, size: 16.9, font: "uiMedium", color: INK },
  { text: "Clear Sky", x: MIDDLE, y: 243.35, size: 44.63, font: "ui", align: "center", color: WHITE },
  { text: "Tuesday, May 19, 2026", x: MIDDLE, y: 401, size: 18.63, font: "ui", align: "center", color: WHITE },
  { text: "°C", x: 162.5, y: 778.9, size: 16.9, font: "uiMedium", color: INK },
  { text: "°F", x: 230.45, y: 778.95, size: 16.9, font: "uiMedium", color: INK },
];
const DEGREES: Omit<Line, "text"> = { x: 206.3, y: 354.6, size: 101.7, font: "uiMedium", align: "center", color: WHITE };

/** The sky reaches this far past the screen, for a cut-out with a rim of its own. */
const BLEED = 2;

/** Draws the whole screen, square at the corners. */
export function drawWeatherApp(stage: Stage, plane: Plane, state: WeatherAppState): void {
  stage.fill(plane, rect(-BLEED, -BLEED, APP.width + 2 * BLEED, APP.height + 2 * BLEED), SKY);
  drawCity(stage, plane, APP.width, state.time);
  drawFrosted(stage, plane, SEARCH);
  drawFrosted(stage, plane, UNITS);
  stage.fill(plane, roundedRect(KNOB.x, KNOB.y, KNOB.w, KNOB.h, KNOB.h / 2), WHITE);
  drawSymbol(stage, plane, "search", 55.1, 122.1, 25.8, INK);
  for (const line of LINES) stage.text(plane, line.text, line.x, line.y, line, line.color);
  stage.text(plane, `${state.degrees}°`, DEGREES.x, DEGREES.y, DEGREES, DEGREES.color);
  if (state.camera) stage.fill(plane, circle(CAMERA.x, CAMERA.y, CAMERA.r), CAMERA.color);
  if (state.status) drawStatusBar(stage, plane, state.status);
}

/** A pill of white glass with a brighter rim. */
function drawFrosted(stage: Stage, plane: Plane, { x, y, w, h, fill, edge }: typeof SEARCH): void {
  stage.fill(plane, roundedRect(x, y, w, h, h / 2), WHITE, fill);
  stage.stroke(plane, roundedRect(x + 0.5, y + 0.5, w - 1, h - 1, (h - 1) / 2), 1, WHITE, edge);
}
