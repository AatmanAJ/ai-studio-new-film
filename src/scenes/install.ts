/**
 * "Installing app to your device": the download tile slides in with a progress bar under it. The camera then jumps in on
 * the bar, which creeps along and, as it nears the end, begins to turn green.
 */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { roundedRect, type Path } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawSymbol } from "../parts/symbols.ts";
import data from "../tracks/install.json" with { type: "json" };
import { drawLitTile } from "./install/light.ts";

const track = new Tracks(data);

/** The jump in on the bar. */
const CLOSE_UP = 1664;

const TEXT = "Installing app to your device";
const INK = "#d3d3d3";

interface Bar {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface Label {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly ink: string;
}

/** The first shot, as it stands on frame 1646. Lengths in film pixels. */
const WIDE = {
  tile: { x: 1067.5, y: 433.7, w: 393.6 },
  label: { x: 831.15, y: 733.25, size: 34.73, ink: "#c4c4c4" },
  icon: { x: 1068, y: 434.7, size: 217.2 },
  track: { left: 715, right: 1419.9, top: 831.1, bottom: 845.3 },
  fill: { left: 715, top: 831.7, bottom: 844.2 },
} as const;

/** The second shot, as it stands on frame 1676. The bar runs out of the frame on both sides. */
const CLOSE = {
  label: { x: 319.35, y: 408.05, size: 99.65, ink: INK },
  track: { left: -200, right: 2400, top: 689.7, bottom: 729.4 },
  fill: { left: -200, top: 691.4, bottom: 726.5 },
} as const;

const TRACK_GREY = "#232323";
const PALE_BLUE = "#83a5f7";
/** The track in close-up is glass: some of the bar's light shines through. */
const TRACK_GLASS = { color: "#565656", alpha: 0.41 } as const;
const BLUE_TO_GREEN: Paint = { from: [1345, 0], to: [1608, 0], stops: [[0, "#3f83f0"], [1, "#1ba350"]] };
/** One sigma, in film pixels. */
const BAR_GLOW = 32;

export function draw(stage: Stage, frame: number): void {
  const pan = track.at("pan", frame);
  const plane = within(SCREEN, pan, 0, 1);
  if (frame < CLOSE_UP) drawWide(stage, plane, pan, frame);
  else drawCloseUp(stage, plane, frame);
  stage.defocus(track.at("blur", frame));
}

function drawWide(stage: Stage, plane: Plane, pan: number, frame: number): void {
  const { tile, icon, label, fill } = WIDE;
  drawLitTile(stage, { ...tile, x: tile.x + pan }, frame, track.group("light", ["turn", "gain"], frame));
  drawSymbol(stage, plane, "download:48px", icon.x, icon.y, icon.size, INK);
  drawLabel(stage, plane, label);
  stage.fill(plane, bar(WIDE.track), TRACK_GREY);
  stage.fill(plane, bar({ ...fill, right: track.at("loaded", frame) }), PALE_BLUE);
}

function drawCloseUp(stage: Stage, plane: Plane, frame: number): void {
  const loaded = bar({ ...CLOSE.fill, right: track.at("loaded", frame) });
  drawLabel(stage, plane, CLOSE.label);
  stage.glow({ spread: BAR_GLOW }, (on) => on.fill(plane, loaded, BLUE_TO_GREEN));
  stage.fill(plane, bar(CLOSE.track), TRACK_GLASS.color, TRACK_GLASS.alpha);
  stage.fill(plane, loaded, BLUE_TO_GREEN);
}

function drawLabel(stage: Stage, plane: Plane, { x, y, size, ink }: Label): void {
  stage.text(plane, TEXT, x, y, { font: "uiSemiBold", size }, ink);
}

/** A bar with round ends. */
const bar = ({ left, right, top, bottom }: Bar): Path =>
  roundedRect(left, top, right - left, bottom - top, Math.min(right - left, bottom - top) / 2);
