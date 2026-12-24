/** The "Build" button of the second half of the film: a little taller than the first one, with a rounder command key. */
import { within, type Plane } from "../engine/geometry.ts";
import { parsePath } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import type { ButtonLayout } from "./composer.ts";

/** Four loops of radius 3 around a square of 6. */
const LOOPS = parsePath("M-3 -6V6A3 3 0 1 1 -6 3H6A3 3 0 1 1 3 6V-6A3 3 0 1 1 6 -3H-6A3 3 0 1 1 -3 -6Z");
const COMMAND = { x: 21.95, y: -0.1, size: 1.503, line: 1.63 };

function drawCommand(stage: Stage, plane: Plane, color: string): void {
  stage.stroke(within(plane, COMMAND.x, COMMAND.y, COMMAND.size), LOOPS, COMMAND.line, color);
}

export const BUTTON: ButtonLayout = {
  width: 221.55, height: 74.45, radius: 26.5, line: 2.1, fill: "#303030",
  text: { x: -82.45, y: 10.6, size: 31.5 }, drawCommand, enter: [70, 0.9],
};
