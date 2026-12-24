/**
 * Projective geometry for flat graphics.
 *
 * Every surface in the film (the frame, a panel the camera zooms into, an icon hanging in space) is a plane with its own
 * (x, y) coordinates. A `Plane` is the 3x3 homography that takes those coordinates to homogeneous screen coordinates, so
 * the same drawing code works flat or in perspective.
 */
export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
/** Row-major 3x3. */
export type Plane = readonly [number, number, number, number, number, number, number, number, number];

export const SCREEN: Plane = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export const toScreen = (m: Plane, x: number, y: number): Vec2 => {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
};

/** Screen pixels per unit of the plane around a point: the square root of how much it enlarges area there. */
export function localScale(m: Plane, [x, y]: Vec2): number {
  const [X, Y] = toScreen(m, x, y);
  const w = m[6] * x + m[7] * y + m[8];
  const [xx, xy] = [(m[0] - X * m[6]) / w, (m[1] - X * m[7]) / w];
  const [yx, yy] = [(m[3] - Y * m[6]) / w, (m[4] - Y * m[7]) / w];
  return Math.sqrt(Math.abs(xx * yy - xy * yx));
}

export function multiply(a: Plane, b: Plane): Plane {
  const out = new Array<number>(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6];
  return out as unknown as Plane;
}

/** A sub-plane whose origin sits at (x, y) and whose unit is `sx` by `sy` of the parent's. */
export const within = (m: Plane, x: number, y: number, sx = 1, sy = sx): Plane =>
  multiply(m, [sx, 0, x, 0, sy, y, 0, 0, 1]);

/** The plane turned clockwise about its origin. */
export const rotated = (m: Plane, radians: number): Plane => {
  const c = Math.cos(radians);
  const s = Math.sin(radians);
  return multiply(m, [c, -s, 0, s, c, 0, 0, 0, 1]);
};
