/**
 * The AI Studio mark: two rounded wedges, the lower one the upper one turned half round. Clouds of colour drift over
 * them. Everything here is in mark widths, so the caller's plane sets the size.
 */
import { rotated, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { capsule, type Path } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import colors from "../tracks/mark-colors.json" with { type: "json" };

/** Radii of a wedge's big and small ends. */
const BIG = 0.269;
const SMALL = 0.1205;
/** Height of the whole mark. */
export const MARK_HEIGHT = 0.9895;

/** The upper wedge: big end left, flat side up. */
export const WEDGE: Path = capsule([BIG, BIG], BIG, [1 - SMALL, SMALL], SMALL);

/** A round patch of colour that thins out over `soft` on either side of `radius`. */
interface Patch {
  readonly at: Vec2;
  readonly radius: number;
  readonly soft: number;
  readonly strength: number;
  readonly color: string;
}

/** A patch that drifts and grows; its place and radius are in the track, under its name. */
interface Cloud extends Omit<Patch, "at" | "radius"> {
  readonly name: string;
}

/** In painting order, on black. */
const UPPER: readonly Cloud[] = [
  { name: "blue", soft: 0.348, strength: 0.986, color: "#3586fc" },
  { name: "green", soft: 0.298, strength: 0.647, color: "#01ff70" },
  { name: "yellow", soft: 0.335, strength: 1, color: "#fffc40" },
];
const LOWER: readonly Cloud[] = [
  { name: "blue", soft: 0.241, strength: 0.99, color: "#3783fc" },
  { name: "amber", soft: 0.27, strength: 0.873, color: "#ffbb09" },
  { name: "red", soft: 0.238, strength: 0.762, color: "#ff4f25" },
];

const drift = new Tracks(colors);

/** The plane of the lower wedge, which is drawn as if it were the upper one. */
export const lowerWedge = (plane: Plane): Plane => rotated(within(plane, 1, MARK_HEIGHT), Math.PI);

/** The mark with its top left corner at the plane's origin. `age` counts frames since its colours began to drift. */
export function drawMark(stage: Stage, plane: Plane, age: number): void {
  drawClouds(stage, plane, "top", UPPER, age);
  drawClouds(stage, lowerWedge(plane), "bottom", LOWER, age);
}

/** The colours the mark has when it stands still: brighter ones, a base with patches over it. */
const VIVID: Readonly<Record<"upper" | "lower", { readonly base: string; readonly patches: readonly Patch[] }>> = {
  upper: {
    base: "#00d462",
    patches: [
      { at: [0.61, 0.139], radius: 0.283, soft: 0.115, strength: 1, color: "#00a5ff" },
      { at: [0.725, 0.111], radius: 0.324, soft: 0.088, strength: 0.988, color: "#1580fd" },
      { at: [0.531, 0.627], radius: 0.172, soft: 0.211, strength: 1, color: "#ffe640" },
    ],
  },
  lower: {
    base: "#1184fe",
    patches: [
      { at: [-0.89, 1.38], radius: 1.6, soft: 0.211, strength: 1, color: "#ffc50c" },
      { at: [-1.19, -0.56], radius: 1.6, soft: 0.18, strength: 1, color: "#ff281e" },
      { at: [0.277, 0.065], radius: 0.193, soft: 0.193, strength: 0.202, color: "#f045f0" },
    ],
  },
};

/** One half of the still mark, as if it were in place: `plane` is the plane of the whole mark. */
export function drawVividWedge(stage: Stage, plane: Plane, half: "upper" | "lower"): void {
  const own = half === "upper" ? plane : lowerWedge(plane);
  const { base, patches } = VIVID[half];
  stage.fill(own, WEDGE, base);
  for (const patch of patches) drawPatch(stage, own, patch);
}

function drawClouds(stage: Stage, plane: Plane, wedge: string, clouds: readonly Cloud[], age: number): void {
  stage.fill(plane, WEDGE, "#000000");
  for (const { name, ...cloud } of clouds) {
    const { x, y, radius } = drift.group(`${wedge}.${name}`, ["x", "y", "radius"], age);
    drawPatch(stage, plane, { ...cloud, at: [x, y], radius });
  }
}

function drawPatch(stage: Stage, plane: Plane, { at, radius, soft, strength, color }: Patch): void {
  const reach = radius + soft;
  const inner = Math.max(0, (radius - soft) / reach);
  const stops = fade(color, strength, 0).map(([t, c]) => [inner + (1 - inner) * t, c] as const);
  stage.fill(plane, WEDGE, { center: at, radius: reach, stops });
}
