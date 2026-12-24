/**
 * The app is ready: a toast reports that Google Sheets is connected and the expense dashboard pushes it off the frame.
 * Then, close up, the pointer clicks "Open spreadsheet" and a browser window tilts up in front of it all.
 */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawPointer } from "../parts/pointer.ts";
import { drawExpenseApp } from "../parts/expense-app.ts";
import data from "../tracks/dashboard.json" with { type: "json" };
import { drawBrowser } from "./dashboard/browser.ts";
import { tilted } from "./dashboard/tilt.ts";
import { drawToast } from "./dashboard/toast.ts";

const track = new Tracks(data);

/** The cut from the whole dashboard to its lower left corner. */
const CLOSE_UP = 658;

/** Where the dashboard stands in the first shot, and film pixels per unit of its artboard. */
const BOARD_LEFT = 290.95;
const BOARD_ZOOM = 0.930556;

/** The camera of the second shot is tracked by the middle of the "Browse files" button. */
const ANCHOR = { x: 278.55, y: 512.3 } as const;

export function draw(stage: Stage, frame: number): void {
  if (frame < CLOSE_UP) return drawArrival(stage, frame);
  drawCloseUp(stage, frame);
  // The shot goes out of focus just before it ends.
  stage.defocus(track.at("blur", frame), { linear: true, beyond: "black" });
}

function drawArrival(stage: Stage, frame: number): void {
  drawToast(stage, track.at("toast.y", frame), track.at("toast.turn", frame));
  drawExpenseApp(stage, within(SCREEN, BOARD_LEFT, track.at("board.y", frame), BOARD_ZOOM));
}

function drawCloseUp(stage: Stage, frame: number): void {
  drawExpenseApp(stage, closeUp(frame), track.at("press", frame));
  if (frame >= track.start("browser.x")) {
    const pose = track.group("browser", ["tipBack", "swing", "roll", "x", "y", "size"], frame);
    drawBrowser(stage, tilted(pose));
  }
  if (frame >= track.start("cursor.x")) {
    const { x, y, size, turn } = track.group("cursor", ["x", "y", "size", "turn"], frame);
    drawPointer(stage, SCREEN, x, y, size, (turn * Math.PI) / 180);
  }
}

function closeUp(frame: number): Plane {
  const { x, y, zoom } = track.group("camera", ["x", "y", "zoom"], frame);
  return within(SCREEN, x - ANCHOR.x * zoom, y - ANCHOR.y * zoom, zoom);
}
