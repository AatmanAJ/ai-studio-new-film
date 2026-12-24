/** The slow wheel of colour behind the editor, larger than the picture, one for each of the two shots. */
import type { Stage } from "../../engine/stage.ts";
import { drawWheel } from "../../parts/color-wheel.ts";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Lengths in film pixels. */
interface Backdrop {
  /** Where the centre is while the window's top right corner is at `window`. */
  readonly center: Point;
  readonly window: Point;
  /** How far the light moves for each pixel the window moves. */
  readonly follow: number;
  readonly radius: number;
  readonly spread: number;
  readonly gain: number;
  /** Clockwise from the right. The blur is so wide that only their mix is ever seen. */
  readonly colors: readonly string[];
}

/** The whole window. The light stays where it is while the window slides in. */
export const WIDE: Backdrop = {
  center: { x: 1433.1, y: 125.2 },
  window: { x: 1803.2, y: 116.8 },
  follow: 0,
  radius: 1056,
  spread: 222,
  gain: 1.1,
  colors: [
    "#6d0723", "#a5411a", "#f56d1e", "#733e17", "#c56e04", "#c6721a", "#927905", "#eb7501",
    "#bbc808", "#05350f", "#db7600", "#abfd36", "#003032", "#206718", "#3c7f68", "#0083c5",
    "#4621b4", "#034400", "#23ac3f", "#453283", "#1f0014", "#090000", "#930c0f", "#db7321",
  ],
};

/** The toolbar. The light drifts a little further than the window does. */
export const CLOSE: Backdrop = {
  center: { x: 1714.1, y: 96.1 },
  window: { x: 1744.9, y: 162.1 },
  follow: 1.25,
  radius: 1344,
  spread: 267,
  gain: 1.34,
  colors: [
    "#012f5b", "#000c1a", "#000007", "#000c0a", "#bb281c", "#0d0f10", "#ff521e", "#100016",
    "#f75c20", "#59390c", "#aa5311", "#825509", "#9d5c09", "#977605", "#894800", "#dad606",
    "#000022", "#084f15", "#61ec2e", "#5c9b59", "#24154e", "#322400", "#007355", "#3d61de",
  ],
};

/** `corner` is the window's top right corner on screen; `turn` in radians. */
export function drawBackdrop(stage: Stage, backdrop: Backdrop, corner: Point, turn: number): void {
  const { center, window, follow, radius, spread, gain, colors } = backdrop;
  const x = center.x + follow * (corner.x - window.x);
  const y = center.y + follow * (corner.y - window.y);
  drawWheel(stage, colors, { x, y, radius, spread, gain }, turn);
}
