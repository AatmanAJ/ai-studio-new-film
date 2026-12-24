/**
 * The phone: a frame of polished metal around a black screen. Its plane has the units of the apps, with the origin in the
 * top left corner of the screen. Its lower end never comes into view, so the frame just runs on down.
 */
import { lerp, progress } from "../engine/ease.ts";
import type { Plane, Vec2 } from "../engine/geometry.ts";
import { circle, polygon, polyline, rect, roundedRect, type Path } from "../engine/path.ts";
import type { Paint, Stage, Stops } from "../engine/stage.ts";
import { BLACK, WHITE } from "../palette.ts";
import { drawStatusBar, type StatusLayout } from "./status-bar.ts";
import { APP } from "./weather-app.ts";

/** The outside of the metal. Its corners are a little squarer than circles: |x|^power + |y|^power = corner^power. */
const OUTLINE = { left: -11.1, right: 424.75, top: -10.3, bottom: 900, corner: 80, power: 2.2 };
const METAL = 7.75;
/** The corners of the lit screen, inside the black border. */
const SCREEN_CORNER = 66;

/** What the metal reflects, as lines along the frame. Distances are from its outer edge inwards. */
const DARK = "#141926";
const EDGES = [
  { from: 0, to: 0.95, color: "#74777f" },
  { from: 6.4, to: METAL, color: "#d0d3de" },
];
/** The bright lines in the middle run out in the corners. Angles are in degrees up the corner, from the side to the top. */
const SIDE_LIGHT = { from: 1.95, to: 5.2, color: "#c8cddc", full: 43, gone: 61 };
const TOP_LIGHT = { from: 2.3, to: 3.8, color: "#bcc1ce", full: 76, gone: 66 };

/** Plastic gaps for the antennas: as long as this, and shaded from the outer edge inwards. */
const GAP = { length: 8.4, side: 138.3, top: 206.8 };
const SIDE_GAP: Stops = [[0, "#5c5d6e"], [0.2, "#767b8f"], [0.42, "#b0b5c4"], [0.8, "#9da5b1"], [1, "#b0b4bc"]];
const TOP_GAP: Stops = [[0, "#3f4450"], [0.35, "#737c8f"], [0.6, "#656e81"], [0.85, "#9da5b5"], [1, "#b0b5c2"]];

/** Power above volume, on the right. */
const BUTTONS = [{ y: 248.1, h: 74 }, { y: 363.6, h: 127.7 }];
const BUTTON = { x: 423.7, w: 3.8, corner: 2.2, edge: "#7d8088", light: "#c8cddc" };
/** The reflections at both ends of a button, counted from the end. */
const BUTTON_ENDS = [
  { from: 0.6, to: 2.2, color: DARK }, { from: 2.3, to: 3.9, color: "#d6d9e4" }, { from: 4, to: 6.9, color: DARK },
];

const CAMERA = { x: 203.9, y: 49.1, r: 11.7, color: "#262626" };
const STATUS: StatusLayout = { scale: 0.975, time: [3.15, 18.5], icons: [2.65, 19] };

/** One place on the outline: where it is, which way is out, and how many degrees up the corner. */
interface Place {
  readonly at: Vec2;
  readonly out: Vec2;
  readonly angle: number;
}

/** The outline from the bottom of the left side to the middle of the top, in small steps. */
const LEFT_HALF: readonly Place[] = [
  { at: [OUTLINE.left, OUTLINE.bottom], out: [-1, 0], angle: 0 },
  ...Array.from({ length: 91 }, (_, angle) => corner(angle)),
  { at: [(OUTLINE.left + OUTLINE.right) / 2, OUTLINE.top], out: [0, -1], angle: 90 },
];

function corner(angle: number): Place {
  const { left, top, corner: size, power } = OUTLINE;
  const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const [nx, ny] = [c ** (2 - 2 / power), s ** (2 - 2 / power)];
  const length = Math.hypot(nx, ny);
  return { at: [left + size - size * c ** (2 / power), top + size - size * s ** (2 / power)], out: [-nx / length, -ny / length], angle };
}

const inwards = ({ at, out }: Place, distance: number): Vec2 => [at[0] - out[0] * distance, at[1] - out[1] * distance];
const mirrored = ([x, y]: Vec2): Vec2 => [OUTLINE.left + OUTLINE.right - x, y];

/** The outline moved inwards, all the way round. */
function inset(distance: number): readonly Vec2[] {
  const half = LEFT_HALF.map((place) => inwards(place, distance));
  return [...half, ...half.map(mirrored).reverse()];
}

/** One side's or the top's share of a bright line, which thins out in the corner. */
function light({ from, to, full, gone }: typeof SIDE_LIGHT): readonly Vec2[] {
  const middle = (from + to) / 2;
  const lit = LEFT_HALF.filter(({ angle }) => (gone > full ? angle <= gone : angle >= gone));
  const edge = (side: number): Vec2[] => lit.map((place) => inwards(place, lerp(side, middle, progress(place.angle, full, gone))));
  return [...edge(from), ...edge(to).reverse()];
}

const BODY = polygon(inset(0));
const INSIDE = polygon(inset(METAL));
const SIDE = light(SIDE_LIGHT);
const TOP = light(TOP_LIGHT);
const LIGHTS: ReadonlyArray<{ readonly path: Path; readonly color: string }> = [
  { path: polygon(SIDE), color: SIDE_LIGHT.color },
  { path: polygon(SIDE.map(mirrored)), color: SIDE_LIGHT.color },
  { path: polygon(TOP), color: TOP_LIGHT.color },
  { path: polygon(TOP.map(mirrored)), color: TOP_LIGHT.color },
];

/** The lit part of the screen, for an app that fills it. */
export const SCREEN_OUTLINE: Path = roundedRect(0, 0, APP.width, APP.height, SCREEN_CORNER);

/** The device with its screen off. Whatever is on the screen is drawn over it. */
export function drawPhone(stage: Stage, plane: Plane): void {
  for (const button of BUTTONS) drawButton(stage, plane, button);
  stage.fill(plane, BODY, DARK);
  for (const { from, to, color } of EDGES) stage.stroke(plane, polyline(inset((from + to) / 2)), to - from, color);
  for (const { path, color } of LIGHTS) stage.fill(plane, path, color);
  drawGaps(stage, plane);
  stage.fill(plane, INSIDE, BLACK);
}

function drawGaps(stage: Stage, plane: Plane): void {
  const { left, right, top } = OUTLINE;
  const half = GAP.length / 2;
  const shade = (from: Vec2, to: Vec2, stops: Stops): Paint => ({ from, to, stops });
  stage.fill(plane, rect(left, GAP.side, METAL, GAP.length), shade([left, 0], [left + METAL, 0], SIDE_GAP));
  stage.fill(plane, rect(right - METAL, GAP.side, METAL, GAP.length), shade([right, 0], [right - METAL, 0], SIDE_GAP));
  stage.fill(plane, rect(GAP.top - half, top, GAP.length, METAL), shade([0, top], [0, top + METAL], TOP_GAP));
}

function drawButton(stage: Stage, plane: Plane, { y, h }: (typeof BUTTONS)[number]): void {
  const { x, w, corner: r, edge, light: face } = BUTTON;
  stage.fill(plane, roundedRect(x, y, w, h, [0, r, r, 0]), edge);
  const [first, last] = [BUTTON_ENDS[0].from, BUTTON_ENDS[BUTTON_ENDS.length - 1].to];
  stage.fill(plane, rect(x, y + first, w - 0.6, h - 2 * first), edge);
  stage.fill(plane, rect(x + 0.4, y + last, w - 0.8, h - 2 * last), face);
  for (const { from, to, color } of BUTTON_ENDS) {
    stage.fill(plane, rect(x + 1, y + from, w - 2, to - from), color);
    stage.fill(plane, rect(x + 1, y + h - to, w - 2, to - from), color);
  }
}

/** The time, signal, battery and camera, which stay on top of every app. */
export function drawScreenTop(stage: Stage, plane: Plane): void {
  stage.fill(plane, circle(CAMERA.x, CAMERA.y, CAMERA.r), CAMERA.color);
  drawStatusBar(stage, plane, WHITE, STATUS);
}
