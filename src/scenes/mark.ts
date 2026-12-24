/** Out of the point where the apps vanished the mark springs open; its halves slide apart along two rails, which spread. */
import { rotated, SCREEN, within, type Plane } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawVividWedge, MARK_HEIGHT } from "../parts/mark.ts";
import { drawRails } from "../parts/rails.ts";
import data from "../tracks/mark.json" with { type: "json" };

const track = new Tracks(data);

/** The size, in film pixels, that the track of the opening mark counts in. */
const UNIT = 160;
/** From here on the halves move on their own. */
const APART = 258;
const HALVES_GONE = 296;
const HALVES = ["upper", "lower"] as const;

export function draw(stage: Stage, frame: number): void {
  drawRails(stage, frame);
  if (frame >= HALVES_GONE) return;
  const paint = (on: Stage, size = 1): void => {
    for (const half of HALVES) drawVividWedge(on, frame < APART ? opening(frame, size) : sliding(half, frame), half);
  };
  const { spread, gain, size } = track.group("glow", ["spread", "gain", "size"], frame);
  stage.glow({ spread, gain }, (on) => paint(on, size));
  paint(stage);
}

/** The mark swings open towards the viewer: a flat shape squeezed and leaning until it stands straight. */
function opening(frame: number, size: number): Plane {
  const { x, y, xx, xy, yx, yy } = track.group("open", ["x", "y", "xx", "xy", "yx", "yy"], frame);
  return centred(within([UNIT * xx, UNIT * yx, x, UNIT * xy, UNIT * yy, y, 0, 0, 1], 0, 0, size));
}

function sliding(half: "upper" | "lower", frame: number): Plane {
  const { x, y, size, turn } = track.group(half, ["x", "y", "size", "turn"], frame);
  return centred(rotated(within(SCREEN, x, y, size), (turn * Math.PI) / 180));
}

/** Moves the plane's origin from the middle of the mark to its corner. */
const centred = (plane: Plane): Plane => within(plane, -0.5, -MARK_HEIGHT / 2);
