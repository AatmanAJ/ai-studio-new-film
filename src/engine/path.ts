/** Outlines as data: every shape and every letter in the film is a list of these commands. */
import type { Vec2 } from "./geometry.ts";

/** One path command, y down: move, line, quadratic, cubic or close. */
export type Command =
  | readonly ["M" | "L", number, number]
  | readonly ["Q", number, number, number, number]
  | readonly ["C", number, number, number, number, number, number]
  | readonly ["Z"];

export type Path = readonly Command[];

/** Control-point distance that makes a cubic follow a quarter circle of radius 1. */
const ARC = 0.5522847498;

/** A rectangle with circular corners. `r` is one radius, or four from the top left, clockwise. */
export function roundedRect(x: number, y: number, w: number, h: number, r: number | readonly number[]): Path {
  const most = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = (typeof r === "number" ? [r, r, r, r] : r).map((v) => Math.max(0, Math.min(v, most)));
  const [x1, y1] = [x + w, y + h];
  const k = 1 - ARC;
  return [
    ["M", x + tl, y],
    ["L", x1 - tr, y], ["C", x1 - tr * k, y, x1, y + tr * k, x1, y + tr],
    ["L", x1, y1 - br], ["C", x1, y1 - br * k, x1 - br * k, y1, x1 - br, y1],
    ["L", x + bl, y1], ["C", x + bl * k, y1, x, y1 - bl * k, x, y1 - bl],
    ["L", x, y + tl], ["C", x, y + tl * k, x + tl * k, y, x + tl, y],
    ["Z"],
  ];
}

export const rect = (x: number, y: number, w: number, h: number): Path => polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

export const circle = (x: number, y: number, r: number): Path => roundedRect(x - r, y - r, 2 * r, 2 * r, r);

/** The outline of two discs and the straight sides that join them. */
export function capsule(a: Vec2, ra: number, b: Vec2, rb: number): Path {
  const axis = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lean = Math.acos((ra - rb) / Math.hypot(b[0] - a[0], b[1] - a[1]));
  const on = (c: Vec2, r: number, angle: number): Vec2 => [c[0] + r * Math.cos(angle), c[1] + r * Math.sin(angle)];
  const [a0, a1] = [on(a, ra, axis + lean), on(a, ra, axis - lean)];
  const [b0, b1] = [on(b, rb, axis - lean), on(b, rb, axis + lean)];
  return [
    ["M", ...a0], ...arc(a0, a1, ra, ra, 0, lean < Math.PI / 2, true),
    ["L", ...b0], ...arc(b0, b1, rb, rb, 0, lean > Math.PI / 2, true),
    ["Z"],
  ];
}

export const polygon = (points: readonly Vec2[]): Path => [
  ...points.map(([x, y], i): Command => [i === 0 ? "M" : "L", x, y]),
  ["Z"],
];

export const polyline = (points: readonly Vec2[]): Path => points.map(([x, y], i): Command => [i === 0 ? "M" : "L", x, y]);

export const line = (a: Vec2, b: Vec2): Path => polyline([a, b]);

/** A smooth curve through all points (Catmull-Rom). A closed one comes back to where it began. */
export function curve(points: readonly Vec2[], closed = false): Path {
  const n = points.length;
  const at = (i: number): Vec2 => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  const pieces = Array.from({ length: closed ? n : n - 1 }, (_, i): Command => {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return [
      "C",
      from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6,
      to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6,
      ...to,
    ];
  });
  return closed ? [["M", ...points[0]], ...pieces, ["Z"]] : [["M", ...points[0]], ...pieces];
}

/** Moves every point of a path. */
export function mapped(path: Path, at: (x: number, y: number) => Vec2): Path {
  return path.map((c): Command => {
    switch (c[0]) {
      case "M": case "L": return [c[0], ...at(c[1], c[2])];
      case "Q": return ["Q", ...at(c[1], c[2]), ...at(c[3], c[4])];
      case "C": return ["C", ...at(c[1], c[2]), ...at(c[3], c[4]), ...at(c[5], c[6])];
      default: return c;
    }
  });
}

/** How many numbers each SVG command takes. */
const ARITY: Readonly<Record<string, number>> = { M: 2, L: 2, H: 1, V: 1, Q: 4, T: 2, C: 6, S: 4, A: 7, Z: 0 };

/** Reads an SVG path string. Relative commands, shorthands and arcs all become absolute M, L, Q, C and Z. */
export function parsePath(svg: string): Path {
  const out: Command[] = [];
  let [x, y, startX, startY] = [0, 0, 0, 0];
  /** The last control point, which the shorthand curves reflect. */
  let control: Vec2 | undefined;
  for (const [, letter, tail] of svg.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    let kind = letter.toUpperCase();
    const relative = letter !== kind;
    const numbers = readNumbers(tail, kind);
    const arity = ARITY[kind];
    for (let i = 0; i === 0 || i < numbers.length; i += arity) {
      const n = numbers.slice(i, i + arity);
      const [dx, dy] = relative ? [x, y] : [0, 0];
      const reflected: Vec2 = control ? [2 * x - control[0], 2 * y - control[1]] : [x, y];
      control = undefined;
      switch (kind) {
        case "M": case "L":
          [x, y] = [n[0] + dx, n[1] + dy];
          out.push([kind, x, y]);
          if (kind === "M") { [startX, startY] = [x, y]; kind = "L"; }
          break;
        case "H": x = n[0] + dx; out.push(["L", x, y]); break;
        case "V": y = n[0] + dy; out.push(["L", x, y]); break;
        case "Q": case "T": {
          const c: Vec2 = kind === "Q" ? [n[0] + dx, n[1] + dy] : reflected;
          [x, y] = [n[arity - 2] + dx, n[arity - 1] + dy];
          out.push(["Q", ...c, x, y]);
          control = c;
          break;
        }
        case "C": case "S": {
          const first: Vec2 = kind === "C" ? [n[0] + dx, n[1] + dy] : reflected;
          const second: Vec2 = [n[arity - 4] + dx, n[arity - 3] + dy];
          [x, y] = [n[arity - 2] + dx, n[arity - 1] + dy];
          out.push(["C", ...first, ...second, x, y]);
          control = second;
          break;
        }
        case "A": {
          const end: Vec2 = [n[5] + dx, n[6] + dy];
          out.push(...arc([x, y], end, n[0], n[1], (n[2] * Math.PI) / 180, n[3] === 1, n[4] === 1));
          [x, y] = end;
          break;
        }
        case "Z": out.push(["Z"]); [x, y] = [startX, startY]; break;
        default: throw new Error(`unknown path command "${letter}"`);
      }
      if (arity === 0) break;
    }
  }
  return out;
}

/** SVG lets numbers and arc flags run together ("a1 1 0 01.5.5"), so arcs are read field by field. */
function readNumbers(text: string, kind: string): number[] {
  if (kind !== "A") return (text.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) ?? []).map(Number);
  const number = "(-?(?:\\d+\\.?\\d*|\\.\\d+)(?:e-?\\d+)?)[\\s,]*";
  const field = new RegExp(`${number}${number}${number}([01])[\\s,]*([01])[\\s,]*${number}${number}`, "gi");
  return [...text.matchAll(field)].flatMap((m) => m.slice(1).map(Number));
}

/** An elliptical arc as cubics of a quarter turn or less, by the conversion in the SVG specification's appendix. */
function arc(from: Vec2, to: Vec2, rx: number, ry: number, tilt: number, large: boolean, sweep: boolean): Command[] {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const [hx, hy] = [(from[0] - to[0]) / 2, (from[1] - to[1]) / 2];
  const [px, py] = [cos * hx + sin * hy, cos * hy - sin * hx];
  const grow = Math.max(1, Math.sqrt((px / rx) ** 2 + (py / ry) ** 2));
  const [a, b] = [rx * grow, ry * grow];
  const rest = Math.max(0, (a * a * b * b) / (a * a * py * py + b * b * px * px) - 1);
  const k = Math.sqrt(rest) * (large === sweep ? -1 : 1);
  const [cx, cy] = [(k * a * py) / b, (-k * b * px) / a];
  const start = Math.atan2((py - cy) / b, (px - cx) / a);
  let turn = Math.atan2((-py - cy) / b, (-px - cx) / a) - start;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;

  const at = (u: number, v: number): Vec2 => [
    cos * (cx + a * u) - sin * (cy + b * v) + (from[0] + to[0]) / 2,
    sin * (cx + a * u) + cos * (cy + b * v) + (from[1] + to[1]) / 2,
  ];
  const pieces = Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9);
  const step = turn / pieces;
  const reach = (4 / 3) * Math.tan(step / 4);
  return Array.from({ length: pieces }, (_, i): Command => {
    const [t0, t1] = [start + i * step, start + (i + 1) * step];
    return [
      "C",
      ...at(Math.cos(t0) - reach * Math.sin(t0), Math.sin(t0) + reach * Math.cos(t0)),
      ...at(Math.cos(t1) + reach * Math.sin(t1), Math.sin(t1) - reach * Math.cos(t1)),
      ...at(Math.cos(t1), Math.sin(t1)),
    ];
  });
}
