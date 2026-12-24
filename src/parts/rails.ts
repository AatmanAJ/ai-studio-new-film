/** Two hairlines, bright in the middle and gone at the ends, that stand on either side of what they lead to. */
import { SCREEN } from "../engine/geometry.ts";
import { line } from "../engine/path.ts";
import { withAlpha } from "../engine/color.ts";
import { HEIGHT, type Stage, type Stops } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import data from "../tracks/mark.json" with { type: "json" };

const track = new Tracks(data);

const COLOR = "#4a4a4b";
const WIDTH = 1.5;
const RAILS_IN = 267;
/** The light falls off along a rail like a bell curve; it is drawn out to this many sigmas. */
const REACH = 3;
const FALLOFF = Array.from({ length: 33 }, (_, i) => (2 * i) / 32 - 1);

/** `light` dims them as a whole. */
export function drawRails(stage: Stage, frame: number, light = 1): void {
  if (frame < RAILS_IN) return;
  const { left, right, lean, reach } = track.group("rails", ["left", "right", "lean", "reach"], frame);
  const half = (REACH * reach) / Math.hypot(1, lean);
  const stops: Stops = FALLOFF.map((at) => [(at + 1) / 2, withAlpha(COLOR, light * Math.exp(-0.5 * (REACH * at) ** 2))]);
  for (const x of [left, right]) {
    const from = [x - half * lean, HEIGHT / 2 - half] as const;
    const to = [x + half * lean, HEIGHT / 2 + half] as const;
    stage.stroke(SCREEN, line(from, to), WIDTH, { from, to, stops });
  }
}
