/**
 * A panel whose rim is lit by colours on the move. They stand in a row, evenly spaced, and the whole row travels over the
 * picture. The rim shows what is above it at the moment, and around the panel the same colours glow in the dark, ever
 * fainter with the distance. In a close shot the row is a plain slanted gradient. In a wide one it spreads from a source
 * on the panel, in long slanted rings.
 */
import { mixColor, withAlpha } from "../engine/color.ts";
import { lerp } from "../engine/ease.ts";
import { multiply, type Plane, type Vec2 } from "../engine/geometry.ts";
import { mapped, rect, roundedRect, type Path } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { BLACK, WHITE } from "../palette.ts";

/** Lengths are panel units, positions count from the middle of the panel. */
export interface Flow {
  /** The row as the rim shows it, and the deeper colours of its light. */
  readonly line: readonly string[];
  readonly light: readonly string[];
  /** Where the first colour stands when the row has not moved, and how far it is from one to the next. */
  readonly first: number;
  readonly step: number;
  /** How much further right the row stands for each unit down. */
  readonly slant: number;
  /** Where rings come from, and how flat they are: 0 for straight lines on both sides, 1 for circles (before the slant). */
  readonly source?: { readonly at: Vec2; readonly squeeze: number };
}

export interface FlowPanel {
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  /** The thickness of the rim. */
  readonly line: number;
  /** The radius of the rim's outer edge. A larger one than `radius` makes the rim thinner in the corners. */
  readonly outer?: number;
  /** How far the black ends before the rim on the left and right, which leaves a slit of light between them. */
  readonly slit?: number;
}

/** One of the blurs a light is made of, in film pixels: it does not grow when the camera comes close. */
export interface Reach {
  readonly spread: number;
  /** How wide the line is before it is blurred. */
  readonly width: number;
  readonly gain: number;
}
/** How far the light of a rim reaches: the same line four times, ever wider and softer. */
const REACH: readonly Reach[] = [
  { spread: 2.5, width: 4, gain: 0.7 },
  { spread: 14, width: 14, gain: 0.275 },
  { spread: 50, width: 40, gain: 0.17 },
  { spread: 200, width: 120, gain: 0.192 },
];
/** The rim is this much weaker along the bottom, and in between from its middle on. */
const SHADE = 0.28;
/** Panel units, larger than any shot. */
const FAR = 4000;
const EVERYWHERE = rect(-FAR, -FAR, 2 * FAR, 2 * FAR);

/** The panel, `shift` units after the row of colours set off. `gain` is the strength of the light. */
export function drawFlowPanel(stage: Stage, plane: Plane, panel: FlowPanel, flow: Flow, shift: number, gain = 1): void {
  const { width, height, radius, line, outer = radius + line / 2, slit = 0 } = panel;
  const middle: Vec2 = [width / 2, height / 2];
  const rim = roundedRect(0, 0, width, height, outer - line / 2);
  drawFlowLight(stage, plane, flow, middle, shift, gain, (on, band) => on.stroke(plane, rim, band / plane[0], WHITE));
  stage.fill(plane, roundedRect(slit, 0, width - 2 * slit, height, radius), BLACK);
  const ring = [
    ...roundedRect(-line / 2, -line / 2, width + line, height + line, outer),
    ...roundedRect(line / 2, line / 2, width - line, height - line, radius - line / 2),
  ];
  fillWithFlow(stage, plane, ring, flow, flow.line, middle, shift);
  stage.fill(plane, ring, { from: middle, to: [width / 2, height], stops: [[0, withAlpha(BLACK, 0)], [1, withAlpha(BLACK, SHADE)]] }, 1, "evenodd");
}

/** The light around something lit by the row. `trace` draws that thing in white, lines `width` film pixels wide. */
export function drawFlowLight(
  stage: Stage, plane: Plane, flow: Flow, middle: Vec2, shift: number, gain: number, trace: (on: Stage, width: number) => void,
  reach = REACH,
): void {
  const tint = (on: Stage): void => fillWithFlow(on, plane, EVERYWHERE, flow, flow.light, middle, shift);
  for (const { spread, width, gain: own } of reach) stage.glow({ spread, gain: gain * own, tint }, (on) => trace(on, width));
}

/** Fills a path of the panel's plane with a row of colours. Rings are round on a plane of their own, so the path is taken there. */
function fillWithFlow(stage: Stage, plane: Plane, path: Path, flow: Flow, colors: readonly string[], middle: Vec2, shift: number): void {
  const { slant, source } = flow;
  if (!source) return stage.fill(plane, path, straightPaint(flow, colors, middle, shift), 1, "evenodd");
  const [x0, y0] = [middle[0] + source.at[0], middle[1] + source.at[1]];
  const { squeeze } = source;
  const round: Plane = [1, slant / squeeze, x0, 0, 1 / squeeze, y0, 0, 0, 1];
  const enter = (x: number, y: number): Vec2 => [x - x0 - slant * (y - y0), squeeze * (y - y0)];
  stage.fill(multiply(plane, round), mapped(path, enter), ringPaint(flow, colors, shift), 1, "evenodd");
}

/** A row of colours as a gradient over a panel with its middle at the given point. */
export function straightPaint({ first, step, slant }: Flow, colors: readonly string[], [x, y]: Vec2, shift: number): Paint {
  const at = (distance: number): Vec2 => {
    const reach = distance / (1 + slant * slant);
    return [x + reach, y - slant * reach];
  };
  const last = colors.length - 1;
  return { from: at(first + shift), to: at(first + shift + last * step), stops: colors.map((color, i) => [i / last, color]) };
}

/** A row of colours outwards from the origin. Those that have not come out yet are left off. */
function ringPaint({ first, step }: Flow, colors: readonly string[], shift: number): Paint {
  const last = colors.length - 1;
  const start = first + shift;
  const radius = start + last * step;
  const out = Math.max(0, -start / step);
  const next = Math.ceil(out);
  const inmost = mixColor(colors[Math.floor(out)], colors[next], out - Math.floor(out));
  return {
    center: [0, 0], radius,
    stops: [[0, inmost], ...colors.slice(next).map((color, i) => [lerp(start, radius, (next + i) / last) / radius, color] as const)],
  };
}
