/** The dark planet that rises under the tile, and the curve of its rim, which the tracer follows. */
import { within, SCREEN, type Plane } from "../engine/geometry.ts";
import { circle, parsePath } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { BLACK } from "../palette.ts";
import { sideOf } from "./tracer.ts";

/** Over the top of the planet from beyond the left edge of the frame, then down a long slope to the right. */
export const RIM = parsePath(
  "M-100 788.5C129.9 623.3 578.8 547.3 921.9 549.7C1356.1 539.7 1725.6 627 1921.1 730.9"
  + "C1969.8 756.7 2390.1 948 2750 985.8C2850 996.3 2950 993.1 3100 993.1",
);

/** Night spreads over the planet from this point behind the tile, out of a blurred ellipse. */
const MIDNIGHT = { x: 997, y: 400, blur: 117 } as const;

/** The night side: `across` and `down` are the radii of the ellipse. */
export function drawNight(stage: Stage, plane: Plane, across: number, down: number): void {
  if (across <= 0 || down <= 0) return;
  stage.clipped(plane, sideOf(RIM, "below"), () => stage.layer({ blur: MIDNIGHT.blur }, (on) =>
    on.fill(within(SCREEN, MIDNIGHT.x, MIDNIGHT.y, across, down), circle(0, 0, 1), BLACK)));
}
