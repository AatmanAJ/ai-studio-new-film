/** Cuts pieces out of a path by length, for lines that draw themselves. */
import type { Vec2 } from "./geometry.ts";
import { polyline, type Path } from "./path.ts";

/** Straight pieces that stand in for one curve. */
const PIECES = 64;

/** The part of a one-piece path between two fractions of its length. On a closed path they may run past 0 or 1. */
export function trimmed(path: Path, from: number, to: number): Path {
  if (to <= from) return [];
  if (from <= 0 && to >= 1) return path;
  const points = flattened(path);
  const marks = distances(points);
  const total = marks[marks.length - 1];
  const at = (fraction: number): Vec2 => pointAt(points, marks, (fraction - Math.floor(fraction)) * total);
  const between = [Math.floor(from), Math.floor(from) + 1].flatMap((turn) =>
    points.filter((_, i) => {
      const fraction = turn + marks[i] / total;
      return fraction > from && fraction < to;
    }));
  return polyline([at(from), ...between, to === 1 ? points[points.length - 1] : at(to)]);
}

/** The corners of a path once its curves are cut into straight pieces. */
export function flattened(path: Path): Vec2[] {
  const points: Vec2[] = [];
  for (const c of path) {
    const [x, y] = points[points.length - 1] ?? [0, 0];
    switch (c[0]) {
      case "M": case "L": points.push([c[1], c[2]]); break;
      case "Q": points.push(...along((t) => [
        (1 - t) ** 2 * x + 2 * t * (1 - t) * c[1] + t * t * c[3],
        (1 - t) ** 2 * y + 2 * t * (1 - t) * c[2] + t * t * c[4],
      ])); break;
      case "C": points.push(...along((t) => [
        (1 - t) ** 3 * x + 3 * t * (1 - t) ** 2 * c[1] + 3 * t * t * (1 - t) * c[3] + t ** 3 * c[5],
        (1 - t) ** 3 * y + 3 * t * (1 - t) ** 2 * c[2] + 3 * t * t * (1 - t) * c[4] + t ** 3 * c[6],
      ])); break;
      case "Z": points.push(points[0]); break;
    }
  }
  return points;
}

const along = (at: (t: number) => Vec2): Vec2[] => Array.from({ length: PIECES }, (_, i) => at((i + 1) / PIECES));

/** How far along the line each point is. */
function distances(points: readonly Vec2[]): number[] {
  const out = [0];
  for (let i = 1; i < points.length; i++) {
    out.push(out[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return out;
}

function pointAt(points: readonly Vec2[], marks: readonly number[], distance: number): Vec2 {
  const next = Math.max(1, marks.findIndex((mark) => mark >= distance));
  const [a, b] = [points[next - 1], points[next]];
  const t = (distance - marks[next - 1]) / (marks[next] - marks[next - 1] || 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
