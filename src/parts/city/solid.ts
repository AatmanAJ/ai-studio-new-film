/**
 * Modelling for the miniature city: a bag of triangles and the few shapes that everything in it is made of.
 *
 * x runs right, y up and z towards the viewer. One unit is a 200th of the picture's width.
 */
import type { Vec2, Vec3 } from "../../engine/geometry.ts";
import type { Material } from "./materials.ts";

/** Takes the coordinates of something's own floor plan and a height to the city's. */
export type Frame = (a: number, b: number, height: number) => Vec3;

export const WORLD: Frame = (x, z, y) => [x, y, z];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scaled = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: Vec3): Vec3 => scaled(a, 1 / (Math.hypot(...a) || 1));

export class Solid {
  /** Nine numbers for each triangle. */
  readonly corners: number[] = [];
  /** The normal at each corner, nine numbers for each triangle. */
  readonly normals: number[] = [];
  /** One for each triangle. */
  readonly materials: Material[] = [];

  /** With normals the triangle is shaded as part of a curved surface, without them as flat. */
  triangle(material: Material, a: Vec3, b: Vec3, c: Vec3, normals?: readonly [Vec3, Vec3, Vec3]): void {
    const flat = unit(cross(subtract(b, a), subtract(c, a)));
    this.corners.push(...a, ...b, ...c);
    this.normals.push(...(normals ?? [flat, flat, flat]).flat());
    this.materials.push(material);
  }

  quad(material: Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
    this.triangle(material, a, b, c);
    this.triangle(material, a, c, d);
  }

  /** A flat outline that every corner can see from the middle, raised from one height to another. */
  prism(frame: Frame, outline: readonly Vec2[], from: number, to: number, side: Material, top = side): void {
    const middle = outline.reduce<Vec2>(([x, y], [a, b]) => [x + a / outline.length, y + b / outline.length], [0, 0]);
    outline.forEach(([a, b], i) => {
      const [c, d] = outline[(i + 1) % outline.length];
      this.quad(side, frame(a, b, from), frame(c, d, from), frame(c, d, to), frame(a, b, to));
      this.triangle(top, frame(a, b, to), frame(c, d, to), frame(...middle, to));
    });
  }

  /** A box from corner (a0, b0) to (a1, b1) of a floor plan. */
  box(frame: Frame, [a0, a1]: Vec2, [b0, b1]: Vec2, [from, to]: Vec2, side: Material, top = side): void {
    this.prism(frame, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], from, to, side, top);
  }

  /** A grid of points as a smooth surface. Rows join up with the first one again when `closed`. */
  sheet(material: Material | ((row: number, column: number) => Material), points: ReadonlyArray<readonly Vec3[]>, closed = false): void {
    const rows = points.length;
    const columns = points[0].length;
    const at = (r: number, c: number): Vec3 =>
      points[closed ? (r + rows) % rows : Math.min(rows - 1, Math.max(0, r))][Math.min(columns - 1, Math.max(0, c))];
    const normals = points.map((row, r) =>
      row.map((_, c) => unit(cross(subtract(at(r, c + 1), at(r, c - 1)), subtract(at(r + 1, c), at(r - 1, c))))));
    for (let r = 0; r < (closed ? rows : rows - 1); r++) {
      const next = (r + 1) % rows;
      for (let c = 0; c + 1 < columns; c++) {
        const [p, q, s, t] = [points[r][c], points[r][c + 1], points[next][c + 1], points[next][c]];
        const [np, nq, ns, nt] = [normals[r][c], normals[r][c + 1], normals[next][c + 1], normals[next][c]];
        const paint = typeof material === "function" ? material(r, c) : material;
        this.triangle(paint, p, q, s, [np, nq, ns]);
        this.triangle(paint, p, s, t, [np, ns, nt]);
      }
    }
  }

  ellipsoid(material: Material, center: Vec3, [rx, ry, rz]: Vec3, detail = 10): void {
    this.sheet(material, Array.from({ length: 2 * detail }, (_, i) => {
      const turn = (Math.PI * i) / detail;
      return Array.from({ length: detail + 1 }, (_, j): Vec3 => {
        const tilt = (Math.PI * j) / detail;
        return add(center, [rx * Math.sin(tilt) * Math.cos(turn), ry * Math.cos(tilt), rz * Math.sin(tilt) * Math.sin(turn)]);
      });
    }), true);
  }

  /** A round bar from `a` to `b` that can taper. */
  bar(material: Material, a: Vec3, b: Vec3, radius: number, end = radius, sides = 6): void {
    const axis = unit(subtract(b, a));
    const across = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const other = cross(axis, across);
    this.sheet(material, Array.from({ length: sides }, (_, i) => {
      const turn = (2 * Math.PI * i) / sides;
      const out = add(scaled(across, Math.cos(turn)), scaled(other, Math.sin(turn)));
      return [add(a, scaled(out, radius)), add(b, scaled(out, end))];
    }), true);
  }
}
