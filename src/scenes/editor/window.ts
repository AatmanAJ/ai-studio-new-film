/**
 * The editor's window: the project's chat on the left, its toolbar and a preview of the app on the right. Lengths are in
 * the interface's own pixels, counted from the window's top right corner, so everything lies at a negative x.
 */
import type { Plane } from "../../engine/geometry.ts";
import { circle, polyline, rect, roundedRect } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import type { TextStyle } from "../../engine/type.ts";
import { WHITE } from "../../palette.ts";
import { drawSymbol, type SymbolName } from "../../parts/symbols.ts";

/** Larger than the frame ever shows of it. */
const WINDOW = { width: 1512, height: 900, corner: 12.5 } as const;
const PANEL = "#1e1e1e";
const CANVAS = "#171717";
const LINE = "#282828";
/** The window's edge is a little see-through. */
const EDGE = { color: "#c8c8c8", alpha: 0.38 } as const;

/** Where the panels meet. */
const HEADER_LINE = 58.23;
const TOOLBAR_LINE = 113.97;
const CHAT_LINE = -1163.1;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly r: number;
  readonly fill?: string;
  readonly edge?: string;
}

const BOXES: readonly Box[] = [
  { x: -238.35, y: 13.05, w: 63.47, h: 33.69, r: 12, edge: "#3c3c3c" },
  { x: -166.85, y: 13.05, w: 73.57, h: 33.69, r: 12, edge: "#3c3c3c" },
  { x: -1150.6, y: 70.01, w: 94.7, h: 32.8, r: 12, fill: "#282828", edge: "#3c3c3c" },
  { x: -1048.4, y: 70.01, w: 59.5, h: 32.8, r: 12, edge: "#262626" },
  // The chat: a message, a card with the steps that were taken, and a button to go back to this point.
  { x: -1500, y: 117.3, w: 320.9, h: 51.9, r: 12, fill: "#232323" },
  { x: -1500, y: 221.4, w: 320.9, h: 311.3, r: 12, edge: "#272727" },
  { x: -1269.2, y: 584.3, w: 89.8, h: 27.8, r: 6, fill: "#303030", edge: "#3c3c3c" },
];

interface Line extends TextStyle {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

const LABEL = { size: 14, font: "uiMedium", color: "#d1d1d1" } as const;
const TEXTS: readonly Line[] = [
  { ...LABEL, text: "3D weather app", x: -936.9, y: 34.7 },
  { ...LABEL, text: "Remix", x: -299.2, y: 34.51 },
  { ...LABEL, text: "Share", x: -226, y: 34.51 },
  { ...LABEL, text: "Publish", x: -154.6, y: 34.51 },
  { ...LABEL, text: "Preview", x: -1122.9, y: 91.7 },
  { ...LABEL, text: "Code", x: -1036.75, y: 91.7 },
  // Most of the chat lies to the left of the frame. Of the message above it, only the last letter is ever seen.
  { text: "d", x: -1447.1, y: 148.3, size: 14, align: "right", color: LABEL.color },
  { text: "personal to-do list app:", x: -1343.4, y: 286.6, size: 12, align: "right", color: "#8a8a8a" },
  { text: "about what has been build}", x: -1299.9, y: 564.15, size: 14, align: "right", color: "#b4b4b4" },
  { text: "View diff", x: -1339.5, y: 602.05, size: 12, color: "#b4b4b4" },
  { text: "Restore", x: -1235.3, y: 602.05, size: 12, font: "uiMedium", color: "#dedede" },
];

interface Icon {
  readonly name: SymbolName;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
}

const TOOL = { size: 17.7, color: "#898989" } as const;
const ICONS: readonly Icon[] = [
  { ...TOOL, name: "edit:20px", x: -814.6, y: 29.25, size: 16 },
  { ...TOOL, name: "arrow_split:20px", x: -313.45, y: 28.96, color: WHITE },
  { ...TOOL, name: "history:20px", x: -70.3, y: 29.08, size: 16 },
  { ...TOOL, name: "settings:20px", x: -30.2, y: 29.08, size: 16 },
  { ...TOOL, name: "sync:20px", x: -164.65, y: 85.71 },
  { ...TOOL, name: "fullscreen:20px", x: -124.55, y: 85.71 },
  { ...TOOL, name: "menu_open:20px", x: -1190.15, y: 82.9 },
  { ...TOOL, name: "redo:20px", x: -1249.3, y: 596.75, size: 14.1, color: "#dedede" },
  ...[385.1, 413.2, 441.25, 469.3].map((y) => ({ name: "check_circle:20px", x: -1204.1, y, size: 14.1, color: "#63c08f" }) as const),
];
const SELECTED_DOT = { x: -1132, y: 87.1, r: 3.1 } as const;

/** The three buttons of the emulator, in their own dark pill beside the phone. */
const REMOTE = { x: -384.2, y: 218.4, w: 61, h: 175.7 } as const;
const REMOTE_FILL = "#303030";
const REMOTE_ICONS: readonly Icon[] = [
  { name: "home", x: -354.1, y: 254.3, size: 24, color: WHITE },
  { name: "arrow_back", x: -354.1, y: 306.75, size: 24, color: WHITE },
  { name: "rotate_90_degrees_ccw", x: -354.1, y: 359, size: 24, color: WHITE },
];

export function drawWindow(stage: Stage, plane: Plane): void {
  const { width, height, corner } = WINDOW;
  stage.clipped(plane, roundedRect(-width, 0, width, height, corner), () => {
    // The edge lies on the light behind the window, not on the window.
    stage.fill(plane, roundedRect(1 - width, 1, width - 2, height - 2, corner - 1), PANEL);
    stage.fill(plane, rect(CHAT_LINE, TOOLBAR_LINE, -CHAT_LINE - 1, height), CANVAS);
  });
  stage.stroke(plane, roundedRect(0.5 - width, 0.5, width - 1, height - 1, corner - 0.5), 1, EDGE.color, EDGE.alpha);
  for (const path of [
    polyline([[-width, HEADER_LINE], [-1, HEADER_LINE]]),
    polyline([[CHAT_LINE, TOOLBAR_LINE], [-1, TOOLBAR_LINE]]),
    polyline([[CHAT_LINE, HEADER_LINE], [CHAT_LINE, height]]),
    polyline([[-1500, 260.9], [-1179.1, 260.9]]),
  ]) stage.stroke(plane, path, 1, LINE);
  for (const box of BOXES) drawBox(stage, plane, box);
  for (const line of TEXTS) stage.text(plane, line.text, line.x, line.y, line, line.color);
  for (const { name, x, y, size, color } of ICONS) drawSymbol(stage, plane, name, x, y, size, color);
  stage.fill(plane, circle(SELECTED_DOT.x, SELECTED_DOT.y, SELECTED_DOT.r), LABEL.color);
  drawRemote(stage, plane);
}

/** `edge` is a line of one pixel inside the box. */
export function drawBox(stage: Stage, plane: Plane, { x, y, w, h, r, fill, edge }: Box): void {
  if (fill) stage.fill(plane, roundedRect(x, y, w, h, r), fill);
  if (edge) stage.stroke(plane, roundedRect(x + 0.5, y + 0.5, w - 1, h - 1, r - 0.5), 1, edge);
}

function drawRemote(stage: Stage, plane: Plane): void {
  const { x, y, w, h } = REMOTE;
  stage.fill(plane, roundedRect(x, y, w, h, w / 2), REMOTE_FILL);
  for (const icon of REMOTE_ICONS) drawSymbol(stage, plane, icon.name, icon.x, icon.y, icon.size, icon.color);
}
