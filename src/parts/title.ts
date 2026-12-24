/**
 * How titles come and go in this film. A line arrives in blue, white washes over it from the left, and it appears and
 * leaves behind soft slanted edges.
 */
import { SCREEN, type Vec2 } from "../engine/geometry.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { measure, type TextStyle } from "../engine/type.ts";
import { TITLE_BLUE, WHITE } from "../palette.ts";

/** A soft edge across a line. Lengths are fractions of the line's width. */
export interface Edge {
  /** Where the edge begins on the baseline, 0 at the line's left end. */
  readonly from: number;
  /** How far it takes to change over. */
  readonly span: number;
  /** How much further right the edge is reached per pixel down, negative when it leans the other way. */
  readonly slant?: number;
}

export interface TitleStyle extends TextStyle {
  readonly tint?: string;
  readonly color?: string;
}

/** The slant of the white wash. */
const WASH_SLANT = 0.27;

/** The two ends of a gradient that runs across a line at (x, y) `width` wide, square to the edge's slant. */
export function acrossLine(x: number, y: number, width: number, { from, span, slant = 0 }: Edge): { from: Vec2; to: Vec2 } {
  const start: Vec2 = [x + from * width, y];
  const reach = (span * width) / (1 + slant * slant);
  return { from: start, to: [start[0] + reach, start[1] - slant * reach] };
}

/** Paint that is white up to the edge and blue after it. */
export const wash = (x: number, y: number, width: number, edge: Edge, color = WHITE, tint = TITLE_BLUE): Paint => ({
  ...acrossLine(x, y, width, { slant: WASH_SLANT, ...edge }),
  stops: [[0, color], [1, tint]],
});

export interface TitleState {
  /** The front of the white wash; without one the line is plain. */
  readonly wash?: Edge;
  /** The line shows left of this edge. */
  readonly reveal?: Edge;
  /** The line is gone left of this edge. */
  readonly hide?: Edge;
}

/** One line of title text with its left end at `x` and its baseline at `y`. */
export function drawTitle(stage: Stage, text: string, x: number, y: number, style: TitleStyle, state: TitleState): void {
  const width = measure(text, style);
  const { color = WHITE, tint = TITLE_BLUE } = style;
  const paint = state.wash ? wash(x, y, width, state.wash, color, tint) : color;
  const edge = state.reveal ?? state.hide;
  const draw = (on: Stage): void => on.text(SCREEN, text, x, y, style, paint);
  if (!edge) return draw(stage);
  const stops = state.reveal ? fade(WHITE, 1, 0) : fade(WHITE, 0, 1);
  stage.masked(SCREEN, { ...acrossLine(x, y, width, edge), stops }, draw);
}
