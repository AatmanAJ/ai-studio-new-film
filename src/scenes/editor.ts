/**
 * The app in the editor that built it. The window floats over a slow wheel of colour, the last of the light washes off
 * the new app, and the camera jumps in on the toolbar, where the pointer presses "Install".
 */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { roundedRect } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { WHITE } from "../palette.ts";
import { drawPointer } from "../parts/pointer.ts";
import { APP, APP_CORNER, drawWeatherApp } from "../parts/weather-app.ts";
import data from "../tracks/editor.json" with { type: "json" };
import { drawInstall } from "./editor/install-button.ts";
import { CLOSE, drawBackdrop, WIDE } from "./editor/light.ts";
import { drawWash } from "./editor/wash.ts";
import { drawWindow } from "./editor/window.ts";

const track = new Tracks(data);

/** The camera jumps in on the toolbar. */
const CLOSE_UP = 1581;
/** The phone's top left corner and scale, in units of the window. */
const PHONE = { x: -759.7, y: 219.35, scale: 0.8633 } as const;
/** The preview's outline, a hair taller than the app's screen, and the light that catches its upper edge. */
const PREVIEW = { x: 0.1, y: -0.5, w: 411.8, h: APP.height + 1, corner: APP_CORNER } as const;
const GLINT: Paint = { from: [0, 0], to: [0, APP_CORNER], stops: fade(WHITE, 0.33, 0) };
/** The app stands still in its preview: the clouds and the rain as they were so many frames after it started. */
const APP_TIME = 40.6;

/** The button turns white. */
const PRESSED = 1610;

export function draw(stage: Stage, frame: number): void {
  const { x, y, scale } = track.group("window", ["x", "y", "scale"], frame);
  const plane = within(SCREEN, x, y, scale);
  drawBackdrop(stage, frame < CLOSE_UP ? WIDE : CLOSE, { x, y }, track.at("light.turn", frame));
  drawWindow(stage, plane);
  drawInstall(stage, plane, frame < CLOSE_UP ? "plain" : frame < PRESSED ? "closeUp" : "pressed", track.at("press", frame));
  if (frame < CLOSE_UP) drawPhone(stage, plane, frame);
  const cursor = track.group("cursor", ["x", "y", "size", "turn"], frame);
  drawPointer(stage, SCREEN, cursor.x, cursor.y, cursor.size, cursor.turn);
  stage.defocus(track.at("blur", frame));
}

function drawPhone(stage: Stage, plane: Plane, frame: number): void {
  const screen = within(plane, PHONE.x, PHONE.y, PHONE.scale);
  const { x, y, w, h, corner } = PREVIEW;
  stage.clipped(screen, roundedRect(x, y, w, h, corner), () => {
    drawWeatherApp(stage, screen, { degrees: 75, time: APP_TIME });
    drawWash(stage, screen, track.group("wash", ["edge", "slide"], frame));
    stage.stroke(screen, roundedRect(x + 0.5, y + 0.5, w - 1, h - 1, corner - 0.5), 1, GLINT);
  });
}
