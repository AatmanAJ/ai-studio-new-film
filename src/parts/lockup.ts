/** The mark with "Google AI Studio" beside it. The name slides out from behind the mark and back. */
import { SCREEN, within, type Vec2 } from "../engine/geometry.ts";
import { fade } from "../engine/ramp.ts";
import type { Stage } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";
import { drawMark } from "./mark.ts";
import { drawWordmark } from "./wordmark.ts";

/** The top left corner and the width of the mark, in film pixels. */
export interface MarkPlace {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

/** The baseline of the name below the top of the mark, in mark widths. */
const BASELINE = 0.9545;
/** The name comes out through a soft slot: hidden up to the first of these offsets into the mark, whole after the second. */
const SLOT = [0.735, 1.09] as const;

export interface NamePlace {
  /** Where the mark would stand if it kept its distance from the name. */
  readonly x: number;
  /** Film pixels per unit of the wordmark. */
  readonly size: number;
}

export function drawName(stage: Stage, mark: MarkPlace, name: NamePlace): void {
  const [from, to] = SLOT.map((at): Vec2 => [mark.x + at * mark.w, 0]);
  const slot = { from, to, stops: fade(WHITE, 0, 1) };
  stage.masked(SCREEN, slot, (on) =>
    drawWordmark(on, SCREEN, name.x, mark.y + BASELINE * mark.w, name.size));
}

/** `age` counts frames since the mark's colours began to drift. */
export const drawMarkAt = (stage: Stage, { x, y, w }: MarkPlace, age: number): void =>
  drawMark(stage, within(SCREEN, x, y, w), age);
