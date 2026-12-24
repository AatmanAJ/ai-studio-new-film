/** "Build that wild idea" drops in, turns white letter by letter, then dissolves from its last letter back to its first. */
import { clamp } from "../engine/ease.ts";
import { mixColor } from "../engine/color.ts";
import { SCREEN } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { advances, type TextStyle } from "../engine/type.ts";
import { WHITE } from "../palette.ts";
import data from "../tracks/wild.json" with { type: "json" };

const track = new Tracks(data);

const LINE = "Build that wild idea";
const FONT = "sansMedium";
const TRACKING = -0.0012;
const ARRIVING_BLUE = "#3084fd";
/** How many letters a change is spread over: some are done while others have yet to begin. */
const SPREAD = LINE.length;
/** How far out of focus a letter is when it is all but gone, in em. */
const DISSOLVED_BLUR = 0.088;

const pens = advances(FONT, LINE, TRACKING);

export function draw(stage: Stage, frame: number): void {
  const { x, y, size } = track.group("line", ["x", "y", "size"], frame);
  const [white, gone] = [track.at("white", frame), track.at("gone", frame)];
  const style: TextStyle = { font: FONT, size };
  Array.from(LINE).forEach((letter, i) => {
    const color = mixColor(ARRIVING_BLUE, WHITE, clamp((white - i) / SPREAD));
    const left = 1 - clamp((i - gone) / SPREAD);
    const blur = (1 - left) * DISSOLVED_BLUR * size;
    if (letter !== " ") stage.layer({ alpha: left, blur }, (on) => on.text(SCREEN, letter, x + pens[i] * size, y, style, color));
  });
}
