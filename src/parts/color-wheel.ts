/** The light of the big reveals: a disc whose colour runs round its centre, far out of focus. */
import { mixColor } from "../engine/color.ts";
import { progress } from "../engine/ease.ts";
import { SCREEN } from "../engine/geometry.ts";
import { circle } from "../engine/path.ts";
import type { Stage, Stops } from "../engine/stage.ts";

/** Lengths in film pixels. */
export interface Wheel {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** One sigma of the blur. */
  readonly spread: number;
  readonly gain: number;
}

/** Colours at even steps clockwise round a circle, the first one to the right. */
export const around = (colors: readonly string[]): Stops =>
  [...colors, colors[0]].map((color, i) => [i / colors.length, color] as const);

/** Colours round a circle that change over time, on the frames where they were measured. */
export type ColorKeys = ReadonlyArray<readonly [frame: number, colors: readonly string[]]>;

/** The colours on any frame, each mixed from the tables before and after it. */
export function colorsAt(keys: ColorKeys, frame: number): readonly string[] {
  const next = keys.findIndex(([at]) => at >= frame);
  if (next <= 0) return keys.at(next)![1];
  const [[from, before], [to, after]] = [keys[next - 1], keys[next]];
  return before.map((color, i) => mixColor(color, after[i], progress(frame, from, to)));
}

/** `turn` turns the colours clockwise, in radians. */
export function drawWheel(stage: Stage, colors: readonly string[], { x, y, radius, spread, gain }: Wheel, turn = 0): void {
  stage.glow({ spread, gain }, (on) =>
    on.fill(SCREEN, circle(x, y, radius), { center: [x, y], angle: turn, stops: around(colors) }));
}
