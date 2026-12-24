/** The top right corner of the editor: a dark window with two rows of buttons. */
import { within, type Plane } from "../../engine/geometry.ts";
import { line, roundedRect, type Path } from "../../engine/path.ts";
import type { Paint, Stage } from "../../engine/stage.ts";
import { BLACK, WHITE } from "../../palette.ts";
import { drawSymbol, type SymbolName } from "../../parts/symbols.ts";

const DARK = "#1e1e1e";
const BORDER = "#3c3c3c";
const DIVIDER = "#282828";
const LIGHT = "#d4d4d4";
const LINE = 4;

/** The window goes on past the left and the bottom of the frame. */
const WINDOW: Path = roundedRect(-900, 168.6, 2675, 1600, [0, 46, 0, 0]);
const DIVIDER_Y = 391.8;

const BUTTON_RADIUS = 46;
const SHARE: Path = roundedRect(837.9, 216.35, 246.7, 127.6, BUTTON_RADIUS);
const DRAW: Path = roundedRect(1603.6, 439.4, 123.5, 123.4, 29);
/** The buttons at the left of the second row share one outline, which comes into the frame at the very end. */
const VIEW: Path = roundedRect(-900, 437, 870, 127, 43);

/** "Publish" gives way when it is clicked, so it is laid out about its own middle. */
const PUBLISH = { x: 1265.2, y: 281.1, outline: roundedRect(-145.15, -63.7, 290.4, 128.7, BUTTON_RADIUS) } as const;
/** The light on it once it is lit falls from its upper left. */
const LIT: Paint = { from: [-60, -37.6], to: [41.9, 125.9], stops: [[0, WHITE], [1, "#999999"]] };

const TEXT = { font: "uiMedium", size: 55.7 } as const;

export interface ButtonState {
  /** Its size, 1 when nobody touches it. */
  readonly press: number;
  /** White, with black text. */
  readonly lit: boolean;
}

interface Icon {
  readonly name: SymbolName;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
}

const ICONS: readonly Icon[] = [
  { name: "arrow_split", x: 541, y: 280.1, size: 71.4, color: "#fdfdfd" },
  { name: "bug_report:20px", x: 1505.8, y: 280.8, size: 72, color: LIGHT },
  { name: "settings:20px", x: 1665.5, y: 280.1, size: 71.6, color: LIGHT },
  { name: "draw:20px", x: 1665.5, y: 501, size: 71.6, color: "#fdfdfd" },
  { name: "fullscreen:20px", x: -94, y: 501.8, size: 72, color: "#898989" },
  { name: "sync:20px", x: -202, y: 501, size: 72, color: "#898989" },
];

export function drawToolbar(stage: Stage, plane: Plane, publish: ButtonState): void {
  stage.fill(plane, WINDOW, DARK);
  stage.stroke(plane, line([-900, DIVIDER_Y], [1774.7, DIVIDER_Y]), LINE, DIVIDER);
  for (const outline of [SHARE, DRAW, VIEW]) stage.stroke(plane, outline, LINE, BORDER);
  for (const { name, x, y, size, color } of ICONS) drawSymbol(stage, plane, name, x, y, size, color);
  stage.text(plane, "Remix", 593.5, 300.4, TEXT, LIGHT);
  stage.text(plane, "Share", 884.2, 300.4, TEXT, LIGHT);
  drawPublish(stage, plane, publish);
}

function drawPublish(stage: Stage, plane: Plane, { press, lit }: ButtonState): void {
  const button = within(plane, PUBLISH.x, PUBLISH.y, press);
  if (lit) stage.fill(button, PUBLISH.outline, LIT);
  stage.stroke(button, PUBLISH.outline, LINE, BORDER);
  stage.text(button, "Publish", 0, 21.1, { ...TEXT, size: 56.3, align: "center" }, lit ? BLACK : LIGHT);
}

/** The line round the window, which lies over everything in it. */
export function drawFrame(stage: Stage, plane: Plane): void {
  stage.stroke(plane, WINDOW, LINE, BORDER);
}
