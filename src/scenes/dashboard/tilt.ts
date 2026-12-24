/** A flat sheet turned in space, seen through the 50 mm lens that motion graphics software starts with. */
import type { Plane } from "../../engine/geometry.ts";
import { HEIGHT, WIDTH } from "../../engine/stage.ts";

/** Distance from the lens to the picture, in film pixels: 50 mm on film 36 mm wide. */
const FOCAL = (WIDTH * 50) / 36;

export interface Pose {
  /** Degrees about the horizontal axis (the top leans away), the vertical one, and the line of sight. */
  readonly tipBack: number;
  readonly swing: number;
  readonly roll: number;
  /** Where the sheet's origin is on the screen, and the size of its unit there. */
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export function tilted({ tipBack, swing, roll, x, y, size }: Pose): Plane {
  const [cosT, sinT] = turn(tipBack);
  const [cosS, sinS] = turn(swing);
  const [cosR, sinR] = turn(roll);
  // The sheet's own axes in space: roll first, then swing, then tip back.
  const across = [cosS * cosR, cosT * sinR + sinT * sinS * cosR, sinT * sinR - cosT * sinS * cosR];
  const down = [-cosS * sinR, cosT * cosR - sinT * sinS * sinR, sinT * cosR + cosT * sinS * sinR];
  const [depthAcross, depthDown] = [(size * across[2]) / FOCAL, (size * down[2]) / FOCAL];
  const [centerX, centerY] = [WIDTH / 2, HEIGHT / 2];
  return [
    size * across[0] + centerX * depthAcross, size * down[0] + centerX * depthDown, x,
    size * across[1] + centerY * depthAcross, size * down[1] + centerY * depthDown, y,
    depthAcross, depthDown, 1,
  ];
}

const turn = (degrees: number): readonly [cos: number, sin: number] => {
  const angle = (degrees * Math.PI) / 180;
  return [Math.cos(angle), Math.sin(angle)];
};
