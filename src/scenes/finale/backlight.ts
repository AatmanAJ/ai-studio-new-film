/** The mark as a black cutout. Six soft lights drift behind it from the lower left to the upper right, changing colour. */
import { rgb } from "../../engine/color.ts";
import type { Ease } from "../../engine/ease.ts";
import { SCREEN, within } from "../../engine/geometry.ts";
import { circle } from "../../engine/path.ts";
import { fade } from "../../engine/ramp.ts";
import type { Stage } from "../../engine/stage.ts";
import type { Tracks } from "../../engine/track.ts";
import { BLACK } from "../../palette.ts";
import { lowerWedge, WEDGE } from "../../parts/mark.ts";
import type { MarkPlace } from "../../parts/lockup.ts";

const LIGHTS = 6;
/** The blur that takes the bands out of the lights, in film pixels. The tracks hold how wide a light is without it. */
const SOFTENING = 10;
/** Lights are drawn out to this many of their sigmas. */
const REACH = 3.2;

/** From 0 in the middle of a light to 1 at its rim, falling off like a bell curve. */
const bell: Ease = (t) => 1 - Math.exp(-0.5 * (REACH * t) ** 2);

export function drawBacklight(stage: Stage, track: Tracks, mark: MarkPlace, frame: number): void {
  const plane = within(SCREEN, mark.x, mark.y, mark.w);
  stage.glow({ spread: SOFTENING }, (on) => {
    for (let i = 0; i < LIGHTS; i++) {
      const { x, y, size, r, g, b } = track.group(`light${i}`, ["x", "y", "size", "r", "g", "b"], frame);
      const reach = REACH * size;
      const stops = fade(rgb(r, g, b), 1, 0, bell);
      on.layer({ mode: "lighter" }, (sheet) => sheet.fill(plane, circle(x, y, reach), { center: [x, y], radius: reach, stops }));
    }
  });
  for (const half of [plane, lowerWedge(plane)]) stage.fill(half, WEDGE, BLACK);
}
