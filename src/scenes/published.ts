/**
 * "Expense tracker is published!": the finished app's badge springs up on the tile while the green light passes behind
 * it. The camera follows the light off to the right, and jumps ahead to catch it running through a dip.
 */
import { mixColor } from "../engine/color.ts";
import { progress } from "../engine/ease.ts";
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawNight } from "../parts/horizon.ts";
import { drawTile, type Tile } from "../parts/tile.ts";
import {
  darken, DIP_THREAD, drawDot, drawThread, drawThreadLight, drawTracer, type Thread, type ThreadColors,
} from "../parts/tracer.ts";
import data from "../tracks/published.json" with { type: "json" };
import { drawBadge } from "./published/badge.ts";
import { drawLeak } from "./published/leak.ts";
import { drawNews } from "./published/news.ts";
import { drawField, FIELD_OUT } from "./rocket/field.ts";
import { GREEN_LINE, RIM_HAZE, RIM_LIGHT, RIM_THREAD, TILE_EDGE } from "./rocket/light.ts";

const track = new Tracks(data);

/** Where the thread is oldest, its line loses its light between these frames. */
const FADING = [962, 985] as const;
const OLD_LINE = "#3c8c4e";
const colorsAt = (frame: number): ThreadColors => ({
  line: [mixColor(GREEN_LINE, OLD_LINE, progress(frame, ...FADING)), "#c8c050"],
  light: ["#0e8c39", "#b29b00", "#e8ca00"],
});

/** The jump along the thread. */
const JUMP = 1005;

export function draw(stage: Stage, frame: number): void {
  if (frame < JUMP) drawAnnouncement(stage, frame);
  else drawTracer(stage, camera(frame), { ...DIP_THREAD, ...reach(frame) }, dotAt(frame));
  stage.defocus(track.at("blur", frame));
}

const camera = (frame: number): Plane =>
  within(SCREEN, track.at("camera.x", frame), track.at("camera.y", frame), track.at("camera.zoom", frame));

const dotAt = (frame: number) => track.group("dot", ["x", "y", "r"], frame);

/** How far the thread has been drawn, and where it changes from green to yellow. */
const reach = (frame: number): Pick<Thread, "head" | "change"> => ({
  head: track.at("head", frame), change: track.group("change", ["from", "to"], frame),
});

function drawAnnouncement(stage: Stage, frame: number): void {
  const plane = camera(frame);
  const thread: Thread = { ...RIM_THREAD, ...reach(frame), light: RIM_LIGHT, colors: colorsAt(frame) };
  drawField(stage, frame);
  drawThread(stage, plane, thread);
  drawHaze(stage, plane, thread, frame);
  // The last of the colours still shows through the night for a few frames.
  if (frame < FIELD_OUT) drawNight(stage, plane, track.at("night.across", frame), track.at("night.down", frame));
  else darken(stage, plane, thread);
  drawDot(stage, SCREEN, dotAt(frame));
  const tile: Tile = track.group("tile", ["x", "y", "w"], frame);
  drawLeak(stage, tile, frame);
  drawTile(stage, tile, TILE_EDGE);
  drawBadge(stage, tile, track.at("badge.radius", frame), track.at("badge.turn", frame));
  drawNews(stage, frame);
}

/** The haze lags behind the camera: it stays in the sky, more and more of it yellow, while the rim slides away below. */
function drawHaze(stage: Stage, plane: Plane, thread: Thread, frame: number): void {
  const { lag, yellow, light } = track.group("haze", ["lag", "yellow", "light"], frame);
  const change = { from: thread.change.from - yellow, to: thread.change.to - yellow };
  drawThreadLight(stage, within(plane, lag, 0), { ...thread, change, light: [RIM_HAZE] }, light);
}
