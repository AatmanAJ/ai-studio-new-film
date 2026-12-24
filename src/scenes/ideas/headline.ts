/** "Build your ideas with Gemini": the words settle down one after the other, in blue, and white washes over the line. */
import { within, type Plane } from "../../engine/geometry.ts";
import type { Stage } from "../../engine/stage.ts";
import type { Tracks } from "../../engine/track.ts";
import { advances } from "../../engine/type.ts";
import { wash } from "../../parts/title.ts";

const TYPE = { font: "uiLight", size: 83.46, tracking: -0.0209 } as const;
/** The left end of the baseline, from the panel's top left corner. */
const PLACE = { x: 171.1, y: -104.1 };
const BLUE = "#0d77ef";
/** The white fades into the blue over a little more than the whole line. */
const WASH_SPAN = 1080;
/** Words grow and shrink about this line down the middle of the panel. */
const MIDDLE = 740;

const LINE = "Build your ideas with Gemini";
/** Where each letter starts, in units of the size. */
const STARTS = advances(TYPE.font, LINE, TYPE.tracking);
const WORDS = [
  { text: "Build", from: 1131 },
  { text: "your", from: 1135 },
  { text: "ideas", from: 1139 },
  { text: "with", from: 1143 },
  { text: "Gemini", from: 1147 },
].map((word) => ({ ...word, x: PLACE.x + STARTS[LINE.indexOf(word.text)] * TYPE.size }));

export function drawHeadline(stage: Stage, panel: Plane, track: Tracks, frame: number): void {
  const paint = wash(PLACE.x, PLACE.y, 1, { from: track.at("wash.x", frame), span: WASH_SPAN, slant: 0 }, undefined, BLUE);
  for (const { text, from, x } of WORDS) {
    if (frame < from) continue;
    const { y, alpha, scale, blur } = track.group("word", ["y", "alpha", "scale", "blur"], frame - from);
    const own = within(panel, MIDDLE * (1 - scale), y + PLACE.y * (1 - scale), scale);
    stage.layer({ alpha, blur }, (on) => on.text(own, text, x, PLACE.y, TYPE, paint));
  }
}
