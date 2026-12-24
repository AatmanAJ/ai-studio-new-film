/**
 * The wave of colour that rolls along the bottom of the frame: a ribbon of blue, red, orange, green and pale blue that
 * is so far out of focus that only its light is left.
 */
import { SCREEN, type Vec2 } from "../engine/geometry.ts";
import { curve, rect, type Path } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import { HEIGHT, WIDTH, type Paint, type Stage } from "../engine/stage.ts";

/** Where the colours meet on the line y = `LEVEL`, and how much further left a border is per pixel down. */
const COLORS = {
  green: { color: "#5ea237", slant: 1.1 },
  orange: { color: "#ed920e", slant: 1.2 },
  red: { color: "#b22c29", slant: 1.3 },
  blue: { color: "#3265ba", slant: -1.4 },
} as const;
const REST = "#3a81c4";
const LEVEL = 1000;
/** A colour gives way to the next one over this many pixels. */
const BLEND = 420;
const SPREAD = 66;

/** The top edge is a curve through these places. */
const KNOTS = [-200, 120, 440, 760, 1080, 1400, 1720, 2120] as const;
export const CREST = ["h0", "h1", "h2", "h3", "h4", "h5", "h6", "h7"] as const;
/** The underside is a straight slope. */
const SLOPE = 0.6;
/** How far the ribbon goes on outside the frame. */
const BEYOND = 600;

export const BORDERS = ["blue", "red", "orange", "green"] as const;
/** The right end of each colour, the height of the crest at each knot and the underside at the frame's left edge. */
export type WaveShape = Readonly<Record<(typeof BORDERS)[number] | (typeof CREST)[number] | "floor", number>>;

/** `covers`: the wave lies over the picture instead of adding its light to it. */
export function drawWave(stage: Stage, shape: WaveShape, covers = false): void {
  stage.glow({ spread: SPREAD, covers }, (on) => on.clipped(SCREEN, ribbon(shape), () => {
    const all = rect(-BEYOND, -HEIGHT, WIDTH + 2 * BEYOND, 4 * HEIGHT);
    on.fill(SCREEN, all, REST);
    for (const [name, { color, slant }] of Object.entries(COLORS) as [keyof typeof COLORS, { color: string; slant: number }][]) {
      on.fill(SCREEN, all, upTo(shape[name], slant, color));
    }
  }));
}

function ribbon(shape: WaveShape): Path {
  const crest = KNOTS.map((x, i): Vec2 => [x, shape[CREST[i]]]);
  const floor = (x: number): Vec2 => [x, shape.floor + SLOPE * x];
  const [left, right] = [-BEYOND, WIDTH + BEYOND];
  return [
    ...curve([[left, shape.h0], ...crest, [right, shape.h7]]),
    ["L", ...floor(right)], ["L", ...floor(left)], ["Z"],
  ];
}

/** Paint that is solid left of a slanted border and gone right of it. */
function upTo(border: number, slant: number, color: string): Paint {
  const reach = BLEND / 2 / (1 + slant * slant);
  return {
    from: [border - reach, LEVEL - slant * reach],
    to: [border + reach, LEVEL + slant * reach],
    stops: fade(color, 1, 0),
  };
}
