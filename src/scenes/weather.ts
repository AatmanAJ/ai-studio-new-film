/** The app is built from the top down: a coloured line passes over a dark screen and leaves the weather behind it. */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { rect, roundedRect } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { hold, Tracks } from "../engine/track.ts";
import { RAINBOW } from "../parts/rainbow.ts";
import { APP, APP_CORNER, drawWeatherApp } from "../parts/weather-app.ts";
import data from "../tracks/weather.json" with { type: "json" };

const track = new Tracks(data);

/** The close shot ends, and the whole phone shows. */
const WIDE = 1512;
/** The frame at which the app's own clock stands at zero. */
const APP_START = 1500;
const DEGREES = [[1442, 72], [1459, 73], [1493, 74], [1519, 75]] as const;

const UNBUILT = "#313131";

/** The line, in units of the screen. Its colours stay where they are when it draws in its ends. */
const LINE = { center: 206, reach: 218.8, thickness: 9.8 };
const RAINBOW_PAINT: Paint = { from: [LINE.center - LINE.reach, 0], to: [LINE.center + LINE.reach, 0], stops: RAINBOW };

/** Its light on what it has just built: how far up the light is half gone, and how softly it ends, in units of the screen. */
const SPILL = {
  close: { alpha: 0.52, reach: 59, blur: 25.4 },
  wide: { alpha: 0.34, reach: 79, blur: 31.6 },
};
const SPILL_WIDTH = 429;

export function draw(stage: Stage, frame: number): void {
  const { x, y, scale } = track.group("app", ["x", "y", "scale"], frame);
  const plane = within(SCREEN, x, y, scale);
  drawBuild(stage, plane, frame);
  stage.defocus(track.at("blur", frame));
}

function drawBuild(stage: Stage, plane: Plane, frame: number): void {
  const front = track.at("scan.front", frame);
  const reach = track.at("scan.reach", frame);
  stage.clipped(plane, roundedRect(0, 0, APP.width, APP.height, APP_CORNER), () => {
    stage.fill(plane, rect(0, 0, APP.width, APP.height), UNBUILT);
    stage.clipped(plane, rect(0, 0, APP.width, front), () => {
      drawWeatherApp(stage, plane, { degrees: hold(DEGREES, frame), time: frame - APP_START, status: "#000000", camera: true });
      drawSpill(stage, plane, front, frame < WIDE ? SPILL.close : SPILL.wide, reach / LINE.reach);
    });
  });
  if (reach > 0) drawLine(stage, plane, track.at("scan.y", frame), reach);
}

function drawLine(stage: Stage, plane: Plane, y: number, reach: number): void {
  const t = LINE.thickness;
  stage.fill(plane, roundedRect(LINE.center - reach, y - t / 2, 2 * reach, t, t / 2), RAINBOW_PAINT);
}

/** Coloured light that lies over the screen just above the line, and goes out as the line shrinks. */
function drawSpill(stage: Stage, plane: Plane, front: number, spill: typeof SPILL.close, strength: number): void {
  const depth = spill.reach + 4 * spill.blur;
  const blur = spill.blur * plane[0];
  stage.layer({ alpha: spill.alpha * strength, blur }, (on) =>
    on.fill(plane, rect(LINE.center - SPILL_WIDTH / 2, front - spill.reach, SPILL_WIDTH, depth), RAINBOW_PAINT));
}
