/**
 * The tracer: a green point of light that runs through the publishing shots on a thread of its own making.
 *
 * The thread is a thin line that glows on one side only, because it is the edge of something dark: the glow is drawn on
 * both sides, then everything on the dark side is painted black. The dot is a flat disc under a stack of blurred copies
 * of itself. Both are drawn on a plane, so a camera move is a move of the plane.
 */
import { localScale, SCREEN, toScreen, type Plane, type Vec2 } from "../engine/geometry.ts";
import { circle, parsePath, rect, type Path } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { BLACK } from "../palette.ts";

const TRACER_GREEN = "#00ca7b";

export interface Dot {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** The light round the dot. Spreads are in radii of the dot; the colours shift towards green further out. */
const HALO: ReadonlyArray<{ readonly spread: number; readonly gain: number; readonly color: string }> = [
  { spread: 0.07, gain: 0.08, color: "#00ca7b" },
  { spread: 0.14, gain: 0.095, color: "#00ca9a" },
  { spread: 0.55, gain: 0.269, color: "#00ca6c" },
  { spread: 1.14, gain: 0.096, color: "#00cae8" },
  { spread: 2.27, gain: 1.147, color: "#00ca53" },
  { spread: 4.03, gain: 0.693, color: "#00ca45" },
];

export function drawDot(stage: Stage, plane: Plane, { x, y, r }: Dot): void {
  const disc = circle(x, y, r);
  const size = r * localScale(plane, [x, y]);
  for (const { spread, gain, color } of HALO) stage.glow({ spread: spread * size, gain }, (on) => on.fill(plane, disc, color));
  stage.fill(plane, disc, TRACER_GREEN);
}

/** Old green light far behind the dot, yellow light near it. */
export interface ThreadColors {
  readonly line: readonly [tail: string, near: string];
  /** The light goes on growing up to the dot. */
  readonly light: readonly [tail: string, near: string, head: string];
}

export interface Thread {
  /** Runs left to right. */
  readonly path: Path;
  /** How far right it has been drawn, on the plane. */
  readonly head: number;
  /** Which side of it is dark. */
  readonly dark: "above" | "below";
  readonly colors: ThreadColors;
  /** Where on the screen it changes from the tail's colour to the yellow. */
  readonly change: { readonly from: number; readonly to: number };
  readonly light: readonly Halo[];
}

/** One layer of the thread's light: how wide a line is blurred by how much, and how strongly it shines. */
export interface Halo {
  readonly spread: number;
  readonly width: number;
  readonly gain: number;
}

/** The second stretch of the thread: into a dip, out of it, and level towards the next shot. */
const DIP = parsePath(
  "M-320 548C-250 548 -180 544.6 -110 554.1C-38.8 563.8 61.7 586.9 146.3 633.1C220.2 673.5 320.7 728.6 372.7 756.9"
  + "C521.1 837.6 768.6 859.4 920.2 793.2C1038.5 741.7 1294.1 678.2 1536.5 677.7C1686.8 677.4 1844.9 677.7 2000 677.6",
);

/** How it looks there: lit from below, and its glow is dimmer than on the rim of the planet. */
export const DIP_THREAD: Omit<Thread, "head" | "change"> = {
  path: DIP,
  dark: "above",
  colors: { line: ["#41d06a", "#e6e23a"], light: ["#13c250", "#b29b00", "#e8ca00"] },
  light: [
    { spread: 3, width: 3.2, gain: 0.4 },
    { spread: 12, width: 7, gain: 0.44 },
    { spread: 48, width: 20, gain: 0.25 },
    { spread: 170, width: 50, gain: 0.62 },
  ],
};

/** The width of the thread; the half of it over the dark side goes dark too. */
const LINE = 4;
/** Film pixels, larger than any shot. */
const FAR = 4000;

/** `strength` fades the thread and its light together. */
export function drawThread(stage: Stage, plane: Plane, thread: Thread, strength = 1): void {
  drawThreadLight(stage, plane, thread, strength);
  stage.clipped(plane, strung(thread), () =>
    stage.stroke(plane, thread.path, LINE, alongThread(plane, thread, thread.colors.line), strength));
}

/** The thread's light without the thread. */
export function drawThreadLight(stage: Stage, plane: Plane, thread: Thread, strength = 1): void {
  const paint = alongThread(plane, thread, thread.colors.light);
  for (const { spread, width, gain } of thread.light) {
    stage.glow({ spread, gain: gain * strength }, (on) => on.clipped(plane, strung(thread), () =>
      on.stroke(plane, thread.path, width, paint)));
  }
}

/** Everything the thread's head has already passed. */
const strung = ({ head }: Thread): Path => rect(-FAR, -FAR, FAR + head, 2 * FAR);

/** Colours along the thread: tail, near, and the head's own if it has one. */
function alongThread(plane: Plane, { head, change }: Thread, [tail, near, tip = near]: readonly string[]): Paint {
  const end = Math.max(toScreen(plane, head, 0)[0], change.to);
  const reached = (change.to - change.from) / (end - change.from);
  return { from: onPlane(plane, change.from), to: onPlane(plane, end), stops: [[0, tail], [reached, near], [1, tip]] };
}

/** Paints everything on the thread's dark side black, which leaves the thread as a lit edge. */
export const darken = (stage: Stage, plane: Plane, { path, dark }: Pick<Thread, "path" | "dark">): void =>
  stage.fill(plane, sideOf(path, dark), BLACK);

/** The part of the plane above or below a path that runs left to right. */
export function sideOf(path: Path, side: "above" | "below"): Path {
  const y = side === "above" ? -FAR : FAR;
  const ends = path.flatMap((c) => (c[0] === "Z" ? [] : [c[c.length - 2] as number]));
  return [...path, ["L", ends[ends.length - 1], y], ["L", ends[0], y], ["Z"]];
}

/** The point of an unturned plane that shows at `x` across the screen. */
function onPlane(plane: Plane, x: number): Vec2 {
  const [left] = toScreen(plane, 0, 0);
  return [(x - left) / localScale(plane, [0, 0]), 0];
}

/** Thread, dark side and dot together: everything the tracer needs in a frame. */
export function drawTracer(stage: Stage, plane: Plane, thread: Thread, dot: Dot): void {
  drawThread(stage, plane, thread);
  darken(stage, plane, thread);
  drawDot(stage, SCREEN, dot);
}
