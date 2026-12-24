/** The words "Google AI Studio" as one outline. Its units are those of `tools/build_wordmark.py`. */
import { within, type Plane } from "../engine/geometry.ts";
import { parsePath, type Path } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";
import data from "./wordmark.json" with { type: "json" };

const WORDMARK: Path = parsePath(data.path);

/** Wordmark units in the width of the mark that stands before it. */
export const UNITS_PER_MARK = 109.4;

/** `x` is where the mark would stand and `y` the baseline; `size` is film pixels per unit. */
export function drawWordmark(stage: Stage, plane: Plane, x: number, y: number, size: number, paint: Paint = WHITE): void {
  stage.fill(within(plane, x, y, size), WORDMARK, paint);
}
