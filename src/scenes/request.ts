/** The Android suggestion lands in the composer, the rest of the wish is typed below it, and "Build" is pressed. */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { rect } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { hold, Tracks } from "../engine/track.ts";
import { advances } from "../engine/type.ts";
import { WHITE } from "../palette.ts";
import { BUTTON } from "../parts/build-button.ts";
import { drawChips } from "../parts/chips.ts";
import { drawButton, drawHint, drawPaintedPanel, drawTool, type Tools } from "../parts/composer.ts";
import { drawContextChip } from "../parts/context-chip.ts";
import { drawPointer } from "../parts/pointer.ts";
import data from "../tracks/request.json" with { type: "json" };
import { PANEL_WIDTH, rimAt, type Seam } from "./request/rim.ts";

const track = new Tracks(data);

/** The hint makes room for the chip here. */
const CHIP_FROM = 1258;
/** The camera jumps out to show the suggestions, then in on the button. */
const WIDE_FROM = 1346;
const BUTTON_FROM = 1397;

const WISH = "Build a weather visualizer on Android. For the background, use Gemini to create a 3D miniature horizontal"
  + " cluster of landmarks\nand buildings representing the requested location.";
/** The wish is written at an even pace. */
const TYPING = { from: 1268, to: 1371 };
const TYPE = { font: "ui", size: 23.483 } as const;
const TYPE_LEFT = 55.17;
/** The first baseline, from the middle of the panel, and the way to the next. */
const TYPE_BASELINE = -6.47;
const LEADING = 35.23;
const CARET = { gap: 3.14, rise: 22.5, width: 1.28, height: 27.7, color: "#fbbc04" };
/** It blinks once there is nothing left to type. */
const CARET_LIT = [[TYPING.from, true], [1379, false], [1387, true], [1394, false]] as const;

/** The hint is a little larger here, and hangs on the middle of the panel. */
const HINT = { x: -4.87, y: -156.4, size: 1.0445, alpha: 0.92 };
const CHIP_LEFT = 46.19;
const TOOLS: Tools = {
  size: 69.6, radius: 26.2, line: 2.1, top: 0, left: { mic: 0, add_circle: 87.05 },
  icons: { mic: { symbol: "mic:20px", size: 45.5, drop: 1.14 }, add_circle: { symbol: "add_circle:20px", size: 36.85, drop: 0 } },
};
/** The row of suggestions below the panel. */
const CHIPS = { x: -6.33, y: 364.1, size: 1.0441 };
/** The button turns white while it is held down. */
const PRESSED_FROM = 1418;

/** Where the rim's colours come from, in the first two shots and in the last. */
const SEAM: Seam = { x: 883, lean: 0.583, pace: 1, from: 1232.6 };
/** The red ahead of the green never shows by the button. */
const BUTTON_SEAM: Seam = { x: 952, lean: 0, pace: 1.254, from: 1307, darkBefore: -12 };
/** The line gets darker towards the bottom. */
const RIM_FADE = 0.22;
/** A little light shows between the black and the line at the bottom, and on the right in the last shot. */
const GAP = 1.2;

export function draw(stage: Stage, frame: number): void {
  const { x, y, zoom, height } = track.group("box", ["x", "y", "zoom", "height"], frame);
  const panel = within(SCREEN, x, y, zoom);
  const onButton = frame >= BUTTON_FROM;
  const { gain, squeeze } = track.group("rim", ["gain", "squeeze"], frame);
  const rim = rimAt(frame, height, onButton ? BUTTON_SEAM : SEAM, { strength: gain, squeeze });
  const gap = { right: onButton ? GAP : 0, bottom: GAP };
  const fill = grey(track.at("box.grey", frame));
  drawPaintedPanel(stage, panel, PANEL_WIDTH, rim, gain, { height, gap, fill, fade: RIM_FADE * gain });
  if (frame < BUTTON_FROM) drawContents(stage, panel, height, frame);
  if (frame < WIDE_FROM || frame >= BUTTON_FROM) drawBuild(stage, panel, height, frame);
  else drawChips(stage, within(panel, CHIPS.x, CHIPS.y, CHIPS.size), { android: { selected: 1 } });
  if (frame >= BUTTON_FROM) {
    const pointer = track.group("pointer", ["x", "y", "size", "turn"], frame);
    drawPointer(stage, SCREEN, pointer.x, pointer.y, pointer.size, pointer.turn);
  }
}

const grey = (level: number): string => `#${Math.round(level).toString(16).padStart(2, "0").repeat(3)}`;

function drawContents(stage: Stage, panel: Plane, height: number, frame: number): void {
  if (frame < CHIP_FROM) drawHint(stage, within(panel, HINT.x, height / 2 + HINT.y, HINT.size), HINT.alpha);
  else drawContextChip(stage, within(panel, CHIP_LEFT, track.at("chip.y", frame)));
  if (frame >= TYPING.from) drawWish(stage, within(panel, TYPE_LEFT, height / 2 + TYPE_BASELINE), frame);
  const { x, y, size } = track.group("tools", ["x", "y", "size"], frame);
  const row = within(panel, x, height - y, size);
  for (const name of ["mic", "add_circle"] as const) drawTool(stage, row, name, 0, TOOLS);
}

/** The wish so far, from the start of its first baseline, and the caret after the last letter. */
function drawWish(stage: Stage, plane: Plane, frame: number): void {
  const letters = Math.floor((WISH.length * (frame - TYPING.from)) / (TYPING.to - TYPING.from));
  const lines = WISH.slice(0, letters).split("\n");
  lines.forEach((line, i) => stage.text(plane, line, 0, i * LEADING, TYPE, WHITE));
  if (!hold(CARET_LIT, frame)) return;
  const end = advances(TYPE.font, lines.at(-1)!).at(-1)! * TYPE.size;
  const top = (lines.length - 1) * LEADING - CARET.rise;
  stage.fill(plane, rect(end + CARET.gap, top, CARET.width, CARET.height), CARET.color);
}

function drawBuild(stage: Stage, panel: Plane, height: number, frame: number): void {
  const { right, bottom, size } = track.group("button", ["right", "bottom", "size"], frame);
  const at = within(panel, PANEL_WIDTH - right, height - bottom, size);
  drawButton(stage, at, { white: frame >= PRESSED_FROM, layout: BUTTON });
}
