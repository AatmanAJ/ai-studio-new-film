/** The outline of a panel in colours that run round its middle, as on the rim of a colour wheel. */
import { mixColor } from "../engine/color.ts";
import { lerp } from "../engine/ease.ts";
import type { Plane, Vec2 } from "../engine/geometry.ts";
import { roundedRect } from "../engine/path.ts";
import type { Stage, Stops } from "../engine/stage.ts";
import { trimmed } from "../engine/trim.ts";

export interface Rim {
  /** The panel, with its top left corner at the plane's origin. The line lies half inside and half outside it. */
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly line: number;
  /** Once round, clockwise; the last colour is the first again. */
  readonly colors: Stops;
}

/** Colours taken along each side. */
const SAMPLES = 48;
/** The sides reach a little into each other, so that no seam shows. */
const OVERLAP = 0.5;

/** `turn` is where the first colour stands, in degrees clockwise from the right. */
export function drawRainbowRim(stage: Stage, plane: Plane, rim: Rim, turn: number): void {
  const { width, height, radius, line } = rim;
  const colorAt = (x: number, y: number): string =>
    onWheel(rim.colors, Math.atan2(y - height / 2, x - width / 2) / (2 * Math.PI) - turn / 360);

  // Each side is one stroke from the middle of a corner to the middle of the next, and the outline starts after a corner.
  const corners: readonly Vec2[] = [[0, 0], [width, 0], [width, height], [0, height]];
  const outline = roundedRect(0, 0, width, height, radius);
  const halfCorner = (Math.PI * radius) / 4;
  const length = 2 * (width + height) - 8 * radius + 8 * halfCorner;
  let start = -halfCorner;
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % corners.length];
    const end = start + (i % 2 === 0 ? width : height) - 2 * radius + 2 * halfCorner;
    const side = trimmed(outline, start / length, (end + OVERLAP) / length);
    const stops = Array.from({ length: SAMPLES + 1 }, (_, k) => {
      const t = k / SAMPLES;
      return [t, colorAt(lerp(from[0], to[0], t), lerp(from[1], to[1], t))] as const;
    });
    stage.stroke(plane, side, line, { from, to, stops });
    start = end;
  });
}

function onWheel(colors: Stops, turns: number): string {
  const at = turns - Math.floor(turns);
  const next = Math.max(1, colors.findIndex(([offset]) => offset >= at));
  const [[start, a], [end, b]] = [colors[next - 1], colors[next]];
  return mixColor(a, b, (at - start) / (end - start));
}
