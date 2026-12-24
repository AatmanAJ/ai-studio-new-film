/** The card with the app's icon grows into a dialog that asks for the connection, and the pointer says yes. */
import { mixColor } from "../../engine/color.ts";
import { SCREEN, within, type Plane } from "../../engine/geometry.ts";
import { line, roundedRect, type Path } from "../../engine/path.ts";
import { fade } from "../../engine/ramp.ts";
import type { Stage } from "../../engine/stage.ts";
import type { Tracks } from "../../engine/track.ts";
import { measure, type TextStyle } from "../../engine/type.ts";
import { BLACK, WHITE } from "../../palette.ts";
import { drawAppIcon, sheets } from "../../parts/app-icons.ts";
import { drawPointer } from "../../parts/pointer.ts";
import { drawSymbol } from "../../parts/symbols.ts";
import { drawInnerGlow } from "./inner-glow.ts";

/** Everything in the dialog is measured in its own units from its top left corner. */
const WIDTH = 552;
const RADIUS = 12;
const EDGE = "#5c5c5c";
/** From the jump closer on the dialog is wider than the frame, and its line is not drawn. */
const EDGE_GONE = 561;

const HEADING = { text: "Use Google Sheets to track your expenses", color: "#e3e3e3" };
/** The heading appears from the left behind a soft edge this wide. */
const HEADING_EDGE = 115;
/** The rule and the cross are placed from the heading's baseline. */
const RULE = { below: 11.1, color: "#3a3a3a" };
const CROSS = { x: 531.7, above: 2.35, reach: 4.15, width: 1.4, color: "#c4c4c4" };
const GEAR = { x: 32.3, y: 311.4, size: 19.4, color: "#5a5a5a" };

const TITLE = { text: "Spreadsheets on autopilot", style: { font: "uiMedium", size: 16 } } as const;
const BODY = {
  lines: ["Automatically turn messy data into neat rows", "and clear dashboards"], style: { size: 14 }, color: "#b5b5b5", leading: 21,
} as const;
/** The middle of the title, the body and the button. */
const MIDDLE = 276.1;

const BUTTON = { width: 86.2, height: 36, radius: 12, fill: "#303030", edge: "#474747", baseline: 5.1 };
const BUTTON_LABEL = { text: "Let’s do it", style: { font: "uiMedium", size: 14 } } as const;

/** The icon's own light, as a part of its size. */
const ICON_GLOW = { spread: 0.195, gain: 1.05 };

/** The pointer enters at this frame. */
const POINTER_FROM = 568;

interface Dialog {
  readonly plane: Plane;
  readonly outline: Path;
}

function placed(track: Tracks, frame: number): Dialog {
  const { x, y, zoom, height } = track.group("card", ["x", "y", "zoom", "height"], frame);
  return { plane: within(SCREEN, x - (zoom * WIDTH) / 2, y, zoom), outline: roundedRect(0, 0, WIDTH, height, RADIUS) };
}

/** The card is black and hides what it slides over. */
export function drawCard(stage: Stage, track: Tracks, frame: number): void {
  const { plane, outline } = placed(track, frame);
  stage.fill(plane, outline, BLACK);
}

/** The dialog shuts out the wave behind it and lights up from below. */
export function drawInside(stage: Stage, track: Tracks, frame: number): void {
  const { plane, outline } = placed(track, frame);
  stage.fill(plane, outline, BLACK, track.at("dialog.dark", frame));
  drawInnerGlow(stage, plane, outline, track.at("glow.gain", frame));
}

/** The card's line while it is drawn from the upper left corner, along the top and down the right side. */
export function drawGrowingEdge(stage: Stage, track: Tracks, frame: number): void {
  const { plane, outline } = placed(track, frame);
  const [front, half] = [track.at("card.reveal", frame) * WIDTH, 0.17 * WIDTH];
  const mask = { from: [front - half, 0], to: [front, half], stops: fade(WHITE, 1, 0) } as const;
  stage.masked(plane, mask, (on) => on.stroke(plane, outline, 1, EDGE));
}

export function drawIcon(stage: Stage, track: Tracks, frame: number): void {
  const { x, y, size } = track.group("icon", ["x", "y", "size"], frame);
  stage.glow({ spread: ICON_GLOW.spread * size, gain: ICON_GLOW.gain }, (on) => drawAppIcon(on, SCREEN, sheets, x, y, size));
  drawAppIcon(stage, SCREEN, sheets, x, y, size, true);
}

/** Everything that is written in the dialog, and the pointer. */
export function drawContents(stage: Stage, track: Tracks, frame: number): void {
  const { plane, outline } = placed(track, frame);
  stage.layer({ alpha: track.at("view.light", frame) }, (on) => {
    if (frame < EDGE_GONE) on.stroke(plane, outline, 1, EDGE);
    drawHeader(on, plane, track, frame);
    drawIcon(on, track, frame);
    drawOffer(on, plane, track, frame);
    drawButton(on, plane, track, frame);
    if (frame >= POINTER_FROM) drawHand(on, track, frame);
  });
}

function drawHeader(stage: Stage, plane: Plane, track: Tracks, frame: number): void {
  const { x, y, size, front, light } = track.group("head", ["x", "y", "size", "front", "light"], frame);
  const at = x + front;
  const mask = { from: [at - HEADING_EDGE / 2, 0], to: [at + HEADING_EDGE / 2, 0], stops: fade(WHITE, 1, 0) } as const;
  stage.masked(plane, mask, (on) => on.text(plane, HEADING.text, x, y, { size }, HEADING.color, light));
  stage.stroke(plane, line([0.5, y + RULE.below], [WIDTH - 0.5, y + RULE.below]), 1, RULE.color, track.at("line.light", frame));
  drawCross(stage, plane, CROSS.x, y - CROSS.above, track.at("cross.light", frame));
  const gear = track.group("gear", ["y", "light"], frame);
  drawSymbol(stage, plane, "settings", GEAR.x, GEAR.y + gear.y, GEAR.size, GEAR.color, gear.light);
}

function drawCross(stage: Stage, plane: Plane, x: number, y: number, light: number): void {
  const { reach, width, color } = CROSS;
  const bars = [[-reach, reach], [reach, -reach]].flatMap(([from, to]) => line([x + from, y - reach], [x + to, y + reach]));
  stage.stroke(plane, bars, width, color, light, "round");
}

function drawOffer(stage: Stage, plane: Plane, track: Tracks, frame: number): void {
  const [title, body] = [track.group("title", ["y", "light"], frame), track.group("body", ["y", "light"], frame)];
  drawCentred(stage, plane, TITLE.text, title.y, TITLE.style, WHITE, title.light);
  BODY.lines.forEach((text, i) => drawCentred(stage, plane, text, body.y + i * BODY.leading, BODY.style, BODY.color, body.light));
}

function drawCentred(stage: Stage, plane: Plane, text: string, y: number, style: TextStyle, color: string, alpha: number): void {
  stage.text(plane, text, MIDDLE - measure(text, style) / 2, y, style, color, alpha);
}

/** The button turns from dark to white under the pointer, and gives way when it is pressed. */
function drawButton(stage: Stage, plane: Plane, track: Tracks, frame: number): void {
  const { y, light, lit, zoom } = track.group("button", ["y", "light", "lit", "zoom"], frame);
  const { width, height, radius, fill, edge, baseline } = BUTTON;
  const own = within(plane, MIDDLE, y, zoom);
  stage.fill(own, roundedRect(-width / 2, -height / 2, width, height, radius), mixColor(fill, WHITE, lit), light);
  stage.stroke(own, roundedRect(-width / 2 + 0.5, -height / 2 + 0.5, width - 1, height - 1, radius - 0.5), 1, edge, light);
  const { text, style } = BUTTON_LABEL;
  stage.text(own, text, -measure(text, style) / 2, baseline, style, mixColor(WHITE, BLACK, lit), light);
}

function drawHand(stage: Stage, track: Tracks, frame: number): void {
  const { x, y, size, turn } = track.group("pointer", ["x", "y", "size", "turn"], frame);
  drawPointer(stage, SCREEN, x, y, size, (turn * Math.PI) / 180);
}
