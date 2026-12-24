/** Four outlines in the brand's colours that stand up behind the phone, one after the other, like echoes of its frame. */
import { mixColor } from "../../engine/color.ts";
import { lerp, smooth } from "../../engine/ease.ts";
import { toScreen, type Plane } from "../../engine/geometry.ts";
import { roundedRect, type Path } from "../../engine/path.ts";
import { fade } from "../../engine/ramp.ts";
import type { Paint, Stage, Stops } from "../../engine/stage.ts";
import { BLACK, WHITE } from "../../palette.ts";

/** They hinge on lines below the picture, seen by a camera at this height and distance. All in film pixels. */
const MIDDLE = 960;
const CAMERA = { y: 508, distance: 2046 };

interface Echo {
  readonly color: string;
  readonly alpha: number;
  /** Half the width, and the height over the hinge, to the middle of the line. */
  readonly reach: number;
  readonly height: number;
  readonly hinge: number;
  /** Frames after the first one. */
  readonly delay: number;
  /** Going inwards from its sides, the line fades between these two distances. */
  readonly inwards: readonly [number, number];
  /** Brightness by height over the hinge, as a share of the height. */
  readonly rising: ReadonlyArray<readonly [height: number, brightness: number]>;
}

/** From the last one to the first. */
const ECHOES: readonly Echo[] = [
  { color: "#ea4335", alpha: 0.2, reach: 875, height: 196, hinge: 1136, delay: 15.7, inwards: [97, 365], rising: [[0, 1], [1, 1]] },
  { color: "#4285f4", alpha: 0.19, reach: 726, height: 328, hinge: 1085, delay: 10.85, inwards: [96, 365], rising: [[0, 0.85], [0.32, 1], [1, 1]] },
  { color: "#fbbc04", alpha: 0.47, reach: 566, height: 523, hinge: 1155, delay: 4.87, inwards: [46, 235], rising: [[0, 0.7], [0.13, 0.77], [0.32, 0.855], [0.46, 0.93], [0.6, 1], [1, 1]] },
  { color: "#0dba5e", alpha: 1, reach: 428, height: 702, hinge: 1140, delay: 0, inwards: [28, 165], rising: [[0, 0.44], [0.14, 0.462], [0.3, 0.54], [0.43, 0.645], [0.53, 0.765], [0.7, 1], [1, 1]] },
];
const CORNER = 118;
/** The line's soft edges, from the middle of the line: where they begin and where they reach full strength. */
const OUTER = [23, 6] as const;
const INNER = [-27, -2] as const;
const EDGE_STEPS = 16;
/** Leaning back further than this, in degrees, an outline is not there yet. */
const LYING = 85;

/** `tilt` tells how far the first echo leans back so many frames in, in degrees. `drop` moves them all down. */
export function drawEchoes(stage: Stage, tilt: (delay: number) => number, drop: number): void {
  const poses = ECHOES.map((echo) => ({ echo, angle: tilt(echo.delay) })).filter(({ angle }) => angle < LYING);
  // One that still leans back is behind those before it. Once upright they share a plane, and the later ones lie on top.
  const inOrder = [...poses.filter(({ angle }) => angle > 0), ...poses.filter(({ angle }) => angle === 0).reverse()];
  for (const { echo, angle } of inOrder) drawEcho(stage, leaning((angle * Math.PI) / 180, echo.hinge + drop, CAMERA.y + drop), echo);
}

/** The plane of an outline that leans away from the camera. Its origin is on the hinge, in the middle of the picture. */
function leaning(angle: number, hinge: number, eye: number): Plane {
  const depth = -Math.sin(angle) / CAMERA.distance;
  return [1, MIDDLE * depth, MIDDLE, 0, Math.cos(angle) + eye * depth, hinge, 0, depth, 1];
}

function drawEcho(stage: Stage, plane: Plane, { color, alpha, reach, height, inwards, rising }: Echo): void {
  // Gradients run evenly over the screen, so their stops are set back where the plane puts them.
  const down = (at: number): number => toScreen(plane, 0, -at * height)[1];
  const stops: Stops = rising.map(([at, brightness]) => [(down(0) - down(at)) / (down(0) - down(1)), mixColor(BLACK, color, brightness)]);
  stage.layer({ alpha }, (layer) =>
    layer.masked(plane, { from: [-reach, -height], to: [reach, -height], stops: fromBothSides(inwards, reach) }, (on) =>
      drawSoftLine(on, plane, reach, height, { from: [0, 0], to: [0, -height], stops })));
}

/** Full strength at both sides, fading out towards the middle. */
function fromBothSides([start, end]: readonly [number, number], reach: number): Stops {
  const half = fade(WHITE, 1, 0, (t) => 1 - (1 - t) ** 1.3).map(([t, shade]) => [lerp(start, end, t) / (2 * reach), shade] as const);
  return [...half, ...half.map(([at, shade]) => [1 - at, shade] as const).reverse()];
}

/** The outline as a stack of ever narrower ones, each covering a little more: a blur that lies in the plane. */
function drawSoftLine(stage: Stage, plane: Plane, reach: number, height: number, paint: Paint): void {
  const arch = (grow: number): Path => {
    const [half, top] = [reach + grow, height + grow];
    return roundedRect(-half, -top, 2 * half, 2 * top, CORNER + grow);
  };
  let covered = 0;
  for (let step = 1; step <= EDGE_STEPS; step++) {
    const t = step / EDGE_STEPS;
    const strength = smooth(t);
    const line = [...arch(lerp(...OUTER, t)), ...arch(lerp(...INNER, t))];
    stage.fill(plane, line, paint, (strength - covered) / (1 - covered), "evenodd");
    covered = strength;
  }
}
