/** How the miniature city is looked at: from a little above, and from so far that nothing gets smaller with distance. */
import type { Vec2, Vec3 } from "../../engine/geometry.ts";

/** The share of a step towards the viewer that shows as a step down the picture. */
export const PITCH = 0.241;
/** The share of a step up that shows as a step up the picture. */
export const UPRIGHT = Math.sqrt(1 - PITCH * PITCH);
/** Where the middle of the ground (0, 0, 0) lies, in units below the top of the screen. */
export const HORIZON = 334.3;
/** Units across the screen. */
export const ACROSS = 200;

/** The camera swings round what lies this far along its line of sight, so that stays where it is in the picture. */
export const PIVOT = 8;
/** As it swings it also leans: what is this far to the right stays level, and every unit further on sinks by this share of the swing. */
export const LEVEL = 114;
export const LEAN = 0.356;

/**
 * Where a point of the city shows in the picture, in units from its top left corner. `swing` is how far it moves to the
 * right for every unit that it lies behind the pivot.
 */
export function seen([x, y, z]: Vec3, swing: number): Vec2 {
  const across = x - swing * (PITCH * y + UPRIGHT * z + PIVOT);
  return [across, HORIZON + PITCH * z - UPRIGHT * y + swing * LEAN * (across - LEVEL)];
}
