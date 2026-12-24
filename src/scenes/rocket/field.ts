/** The colour field that blooms behind the tile, turns slowly, and shrinks away as night falls. */
import type { Stage } from "../../engine/stage.ts";
import { Tracks } from "../../engine/track.ts";
import { drawWheel } from "../../parts/color-wheel.ts";
import data from "../../tracks/rocket.json" with { type: "json" };

const track = new Tracks(data);

const FIELD = [
  "#a57403", "#9b7905", "#85770d", "#6c7318", "#547121", "#3b7028", "#286b36", "#1f6658",
  "#1f5f83", "#1e5498", "#184080", "#0a254b", "#010d1a", "#0e0304", "#390d09", "#6f1e19",
  "#942b21", "#9c341e", "#993d1a", "#994616", "#9d4f12", "#9e580e", "#9e610b", "#a26b06",
];
const CENTER = { x: 960, y: 562 } as const;
/** Radians a frame, clockwise, and the frame on which the first colour points right. */
const TURN = 0.0274;
const LEVEL = 940;

const FIELD_IN = track.start("field.radius");
export const FIELD_OUT = 968;

export function drawField(stage: Stage, frame: number): void {
  if (frame < FIELD_IN || frame >= FIELD_OUT) return;
  drawWheel(stage, FIELD, { ...CENTER, ...track.group("field", ["radius", "spread", "gain"], frame) }, (frame - LEVEL) * TURN);
}
