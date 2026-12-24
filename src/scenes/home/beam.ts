/** The bar of coloured light that runs in from the left and brings the phone, and what it leaves on the phone's screen. */
import { withAlpha } from "../../engine/color.ts";
import { clamp } from "../../engine/ease.ts";
import { SCREEN, type Plane, type Vec2 } from "../../engine/geometry.ts";
import { circle, roundedRect } from "../../engine/path.ts";
import type { Stage, Stops } from "../../engine/stage.ts";
import { RAINBOW } from "../../parts/rainbow.ts";

/** In film pixels. The bar comes from behind the left edge, and lies in a dark groove until it has arrived. */
const BAR = { y: 632.9, height: 117.6 };
const GROOVE = { y: 632.5, height: 114, color: "#252525" };
const HALO = { spread: 67, gain: 0.49 };

export interface Beam {
  /** The two ends of the bar. */
  readonly tail: number;
  readonly tip: number;
  /** Where the rainbow begins and how long it is. It runs on while the bar stands still. */
  readonly start: number;
  readonly length: number;
}

/** `arrived` once the tip is behind the phone. */
export function drawBeam(stage: Stage, { tail, tip, start, length }: Beam, arrived: boolean): void {
  if (tip - tail < BAR.height) return;
  const bar = roundedRect(tail, BAR.y, tip - tail, BAR.height, BAR.height / 2);
  const paint = { from: [start, 0], to: [start + length, 0], stops: RAINBOW } as const;
  if (!arrived) stage.fill(SCREEN, roundedRect(-GROOVE.height, GROOVE.y, 960, GROOVE.height, 0), GROOVE.color);
  stage.glow(HALO, (light) => light.fill(SCREEN, bar, paint));
  stage.fill(SCREEN, bar, paint);
}

const RIPPLE = "#fbbc04";
const RIPPLE_STEPS = 40;

/** A soft ring that spreads over the screen. `inner` and `outer` are the radii where it is half as bright as at its crest. */
export function drawRipple(stage: Stage, plane: Plane, center: Vec2, inner: number, outer: number, alpha: number): void {
  const [crest, width] = [(inner + outer) / 2, outer - inner];
  const radius = crest + width;
  const stops: Stops = Array.from({ length: RIPPLE_STEPS + 1 }, (_, i) => {
    const off = clamp((radius * i) / RIPPLE_STEPS / width - crest / width, -1, 1);
    return [i / RIPPLE_STEPS, withAlpha(RIPPLE, (alpha * (1 + Math.cos(Math.PI * off))) / 2)];
  });
  stage.fill(plane, circle(...center, radius), { center, radius, stops });
}
