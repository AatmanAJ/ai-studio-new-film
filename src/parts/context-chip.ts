/**
 * What a chosen suggestion leaves in the composer: an outlined card with the Android robot, a title over a quieter line,
 * and a cross to throw it out. Measured from its top left corner.
 */
import { within, type Plane } from "../engine/geometry.ts";
import { roundedRect } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { drawAndroid } from "./chip-icons.ts";
import { drawSymbol } from "./symbols.ts";

const CARD = { width: 323.6, height: 74.6, radius: 17, line: 1.55, color: "#3d3d3d" };
const ROBOT = { x: 12.42, y: 12.31, size: 1.1115 };
const LINES = [
  { text: "Build an Android app", left: 72.27, baseline: 28.7, size: 18.27, color: "#d3d3d3" },
  { text: "Android framework", left: 72.58, baseline: 56.46, size: 18.11, color: "#8a8a8a" },
] as const;
const CROSS = { x: 285.1, y: 39.2, size: 26.6, color: "#8b8b8b" };

export function drawContextChip(stage: Stage, plane: Plane): void {
  stage.stroke(plane, roundedRect(0, 0, CARD.width, CARD.height, CARD.radius), CARD.line, CARD.color);
  drawAndroid(stage, within(plane, ROBOT.x, ROBOT.y, ROBOT.size));
  for (const { text, left, baseline, size, color } of LINES) stage.text(plane, text, left, baseline, { size }, color);
  drawSymbol(stage, plane, "close", CROSS.x, CROSS.y, CROSS.size, CROSS.color);
}
