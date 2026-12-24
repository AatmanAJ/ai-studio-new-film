/**
 * The box people type their wish into: a black panel with a coloured rim, two round buttons on the left and "Build" on
 * the right. Measured from the panel's top left corner, in film pixels at the size it first appears.
 */
import { mixColor, withAlpha } from "../engine/color.ts";
import { rotated, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { polyline, roundedRect, type Path } from "../engine/path.ts";
import type { Paint, Stage, Stops } from "../engine/stage.ts";
import { advances } from "../engine/type.ts";
import { BLACK, WHITE } from "../palette.ts";
import { drawSymbol, type SymbolName } from "./symbols.ts";

const COMPOSER_HEIGHT = 275.5;
const RADIUS = 38;
const LINE = 2;

export const HINT = "Describe an app and let Gemini do the rest";
const TEXT_SIZE = 31.4;
export const BASELINE = 77.25;
const HINT_BASELINE = 76.85;
const GREY = "#8b8b8b";
const HAIRLINE = "#3f3f3f";

export const outline = (width: number, height = COMPOSER_HEIGHT): Path => roundedRect(0, 0, width, height, RADIUS);

/** The colours of a rim, once round it clockwise. The light is what the line throws behind the panel. */
export interface Rim {
  readonly line: Stops;
  readonly light: Stops;
}

/** The glow keeps its softness on screen however close the camera is; its source gets a little wider. */
const LIGHT_SPREAD = 35;
const LIGHT_WIDTH = { base: 66, perZoom: 12.6 };

/** A panel that is not the usual one. */
export interface PanelShape {
  readonly height?: number;
  /** How far the black ends before the line on the left and right, which leaves a slit of light between them. */
  readonly slit?: number;
  /** The same on the right and at the bottom only. */
  readonly gap?: { readonly right: number; readonly bottom: number };
  readonly fill?: string;
  /** How much of its brightness the line loses from top to bottom. */
  readonly fade?: number;
}

/** One of the blurs a light is made of, in panel units, so it grows with the panel. */
export interface Halo {
  readonly spread: number;
  /** The width of the line that is blurred. */
  readonly width: number;
  readonly gain: number;
}

/** What a rim is painted with. */
export interface RimPaint {
  readonly line: Paint;
  readonly light: Paint;
  /** Without them the light is the usual one. */
  readonly halos?: readonly Halo[];
}

/** The panel on its light. `turn` is where the rim's first colour stands, in degrees clockwise from the right. */
export function drawPanel(stage: Stage, plane: Plane, width: number, rim: Rim, turn: number, gain = 1, shape: PanelShape = {}): void {
  const center = [width / 2, (shape.height ?? COMPOSER_HEIGHT) / 2] as const;
  const around = (stops: Stops): Paint => ({ center, angle: (turn * Math.PI) / 180, stops });
  drawPaintedPanel(stage, plane, width, { line: around(rim.line), light: around(rim.light) }, gain, shape);
}

/** The same panel with a rim of any paint. */
export function drawPaintedPanel(
  stage: Stage, plane: Plane, width: number, rim: RimPaint, gain = 1,
  { height = COMPOSER_HEIGHT, slit = 0, gap = { right: 0, bottom: 0 }, fill = BLACK, fade = 0 }: PanelShape = {},
): void {
  const path = outline(width, height);
  const zoom = plane[0];
  const halos = rim.halos ?? [{ spread: LIGHT_SPREAD / zoom, width: LIGHT_WIDTH.base / zoom + LIGHT_WIDTH.perZoom, gain: 1 }];
  for (const halo of halos) {
    stage.glow({ spread: halo.spread * zoom, gain: gain * halo.gain }, (on) => on.stroke(plane, path, halo.width, rim.light));
  }
  stage.fill(within(plane, slit, 0), outline(width - 2 * slit - gap.right, height - gap.bottom), fill);
  stage.stroke(plane, path, LINE, rim.line);
  if (fade > 0) {
    const shade: Paint = { from: [0, 0], to: [0, height], stops: [[0, withAlpha(BLACK, 0)], [1, withAlpha(BLACK, fade)]] };
    stage.stroke(plane, path, LINE, shade);
  }
}

/** The grey line that asks for a wish. */
export function drawHint(stage: Stage, plane: Plane, alpha = 1): void {
  stage.text(plane, HINT, 55.2, HINT_BASELINE, { size: TEXT_SIZE }, GREY, alpha);
}

const TYPED = { font: "ui", size: 32.4, tracking: -0.0296 } as const;
const TYPED_LEFT = 52.95;
const CARET = { gap: 3.1, top: 49.8, width: 1.95, height: 38, color: "#fbbc04" };

export function drawTyped(stage: Stage, plane: Plane, text: string, baseline = BASELINE): void {
  stage.text(plane, text, TYPED_LEFT, baseline, TYPED, WHITE);
}

/** The caret stands right after the last letter; a space at the end does not push it on. */
export function drawCaret(stage: Stage, plane: Plane, text: string, baseline = BASELINE): void {
  const end = TYPED_LEFT + advances(TYPED.font, text.trimEnd(), TYPED.tracking).at(-1)! * TYPED.size;
  stage.fill(plane, roundedRect(end + CARET.gap, baseline - BASELINE + CARET.top, CARET.width, CARET.height, 0), CARET.color);
}

/** How the two round buttons are made and where they stand. */
export interface Tools {
  readonly size: number;
  readonly radius: number;
  readonly line: number;
  /** The icons' size, where it is not the usual one. */
  readonly icon?: number;
  readonly top: number;
  readonly left: { readonly mic: number; readonly add_circle: number };
  /** Other icons than the usual ones: `drop` is how far they hang below the middle. */
  readonly icons?: Readonly<Record<"mic" | "add_circle", { readonly symbol: SymbolName; readonly size: number; readonly drop: number }>>;
}
const ICON = 43.6;
const TOOLS: Tools = { size: 69.6, radius: 26.2, line: 2.1, top: 168.6, left: { mic: 51.35, add_circle: 141.55 } };

/** One of the two round buttons, `drop` below its place. */
export function drawTool(stage: Stage, plane: Plane, name: keyof Tools["left"], drop = 0, tools = TOOLS): void {
  const { size, radius, line, icon = ICON } = tools;
  const { symbol, size: own, drop: hang } = tools.icons?.[name] ?? { symbol: name, size: icon, drop: 0 };
  const [x, y] = [tools.left[name], tools.top + drop];
  stage.stroke(plane, roundedRect(x, y, size, size, radius), line, HAIRLINE);
  drawSymbol(stage, plane, symbol, x + size / 2, y + size / 2 + hang, own, GREY);
}

export interface BuildButton {
  /** From grey (0) to blue (1). */
  readonly blue?: number;
  /** The light around it. */
  readonly glow?: number;
  /** Its size while it is pressed. */
  readonly press?: number;
  /** How dark its edges get under the finger. */
  readonly shade?: number;
  /** White with a black label. */
  readonly white?: boolean;
  readonly layout?: ButtonLayout;
}

/** The button's size, and its label's places from its middle. */
export interface ButtonLayout {
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly line: number;
  /** While it is grey. */
  readonly fill: string;
  readonly text: { readonly x: number; readonly y: number; readonly size: number };
  readonly drawCommand: (stage: Stage, plane: Plane, color: string) => void;
  /** The arrow of the enter key: its corner. */
  readonly enter: Vec2;
}
const BUTTON: ButtonLayout = {
  width: 221.9, height: 72.9, radius: 26.5, line: 2.1, fill: "#303336",
  text: { x: -83.05, y: 11.65, size: 31.43 },
  drawCommand: (stage, plane, color) => drawSymbol(stage, plane, "keyboard_command_key:300", 22.25, 0, 40.9, color),
  enter: [70.3, 1.1],
};
/** The button's middle, from the panel's right edge and top. */
const BUTTON_PLACE = { right: 146.65, y: 202.75 };
const EDGE = "#3d3d3d";
const ACTIVE = { fill: "#3f83f0", line: "#2c5899" };
/** Two halos: a close one and a wide faint one. */
const HALOS = [{ spread: 18, color: "#1d2e49" }, { spread: 100, color: "#102544" }];
const SHADE = { flat: 0.12, edge: 0.4, spread: 13 };
/** White, lit from the lower right, in a dark edge that is a little thicker below. */
const LIT = {
  edge: { left: 2.2, top: 2.5, right: 2.2, bottom: 3 },
  paint: { from: [-103.5, -37.2], to: [103.5, 37.2], stops: [[0, "#d9d9d9"], [1, "#fafafa"]] } satisfies Paint,
};

export function drawBuildButton(stage: Stage, plane: Plane, panelWidth: number, state: BuildButton = {}): void {
  drawButton(stage, within(plane, panelWidth - BUTTON_PLACE.right, BUTTON_PLACE.y), state);
}

/** The button with its middle where the plane starts. */
export function drawButton(stage: Stage, plane: Plane, state: BuildButton = {}): void {
  const { blue = 0, glow = 0, press = 1, shade = 0, white = false, layout = BUTTON } = state;
  const { width, height, radius, line, fill } = layout;
  const at = within(plane, 0, 0, press);
  const box = (inset: number): Path =>
    roundedRect(inset - width / 2, inset - height / 2, width - 2 * inset, height - 2 * inset, radius - inset);
  if (white) {
    const { left, top, right, bottom } = LIT.edge;
    stage.fill(at, box(0), EDGE);
    stage.fill(at, roundedRect(left - width / 2, top - height / 2, width - left - right, height - top - bottom, radius - top), LIT.paint);
    return drawBuildLabel(stage, at, layout, BLACK);
  }
  for (const { spread, color } of HALOS) stage.glow({ spread, gain: glow }, (on) => on.fill(at, box(0), color));
  stage.fill(at, box(0), mixColor(fill, ACTIVE.fill, blue));
  if (shade > 0) stage.clipped(at, box(0), () => shadeEdges(stage, at, box(0), shade));
  stage.stroke(at, box(line / 2), line, mixColor(EDGE, ACTIVE.line, blue));
  drawBuildLabel(stage, at, layout, WHITE);
}

/** Darkens a shape a little, and more towards its edges. */
function shadeEdges(stage: Stage, plane: Plane, shape: Path, amount: number): void {
  stage.fill(plane, shape, BLACK, amount * SHADE.flat);
  stage.layer({ alpha: amount * SHADE.edge, blur: SHADE.spread * plane[0] }, (on) =>
    on.fill(plane, [...roundedRect(-400, -200, 800, 400, 0), ...shape], BLACK, 1, "evenodd"));
}

/** "Build" and its keyboard shortcut. */
function drawBuildLabel(stage: Stage, plane: Plane, { text, drawCommand, enter }: ButtonLayout, color: string): void {
  stage.text(plane, "Build", text.x, text.y, { font: "uiMedium", size: text.size }, color);
  drawCommand(stage, plane, color);
  const weight = 2.33;
  const key = within(plane, ...enter);
  stage.stroke(key, polyline([[0, -5.5], [0, 0], [-15.7, 0]]), weight, color, 1, "butt", "miter");
  for (const side of [-1, 1]) {
    const barb = rotated(within(key, -16.4, 0), (side * Math.PI) / 4);
    stage.stroke(barb, polyline([[0, 0], [8.2, 0]]), weight, color);
  }
}
