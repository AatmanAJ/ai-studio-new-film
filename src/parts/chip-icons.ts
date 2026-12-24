/** The small pictures on the suggestion chips. Each is drawn in a box 48 units wide, its coordinates measured from the film. */
import { rotated, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { capsule, circle, mapped, parsePath, rect, type Path } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage, Stops } from "../engine/stage.ts";
import { BLACK } from "../palette.ts";

/** Lines and stars go from deep to light blue, from the lower left to the upper right. */
const BLUES: Stops = [[0, "#346bf1"], [0.5, "#3186ff"], [1, "#4fa0ff"]];

/** A star with four points: `reach` from the middle to a point, `waist` how full its sides are, `blunt` half a point's width. */
const star = (x: number, y: number, reach: number, waist = 0.25, blunt = 0.2): Path => {
  const [near, far] = [waist * reach, reach];
  return mapped(parsePath(
    `M${blunt} ${-far}Q${near} ${-near} ${far} ${-blunt}V${blunt}Q${near} ${near} ${blunt} ${far}`
    + `H${-blunt}Q${-near} ${near} ${-far} ${blunt}V${-blunt}Q${-near} ${-near} ${-blunt} ${-far}Z`,
  ), (dx, dy) => [x + dx, y + dy]);
};

const DISC = circle(0, 0, 1);

const HEAD = {
  dome: parsePath("M7.62 30.2C8.65 22.62 14.98 18.12 21.06 18.12C27.14 18.12 33.47 22.62 34.5 30.2Z"),
  middle: 21.06,
  antenna: { root: [6.06, 19.61], end: [8.32, 15.88], radius: 1.14 },
  paint: { from: [0, 18], to: [0, 30.2], stops: [[0, "#54b15d"], [1, "#41a650"]] } satisfies Paint,
  antennaColor: "#3fa551",
};
/** Where light falls on the dome: on both cheeks. */
const CHEEKS = [{ x: 12, y: 25.4, radius: 5.5 }, { x: 30, y: 25.4, radius: 7 }];
const CHEEK = fade("#78c486", 0.65, 0);
const EYE = { x: 6.23, y: 25.38, width: 1.32, height: 1.56, lean: 0.5 };
/** The outer upper side of each eye catches the light. */
const GLINT = { x: 0.35, y: -0.75, radius: 0.45, color: "#5c5c5c" };

/** The green Android robot, peeping over an edge. */
export function drawAndroid(stage: Stage, plane: Plane): void {
  const { dome, middle, antenna, paint, antennaColor } = HEAD;
  for (const side of [-1, 1]) {
    const at = ([x, y]: readonly number[]): Vec2 => [middle + side * x, y];
    stage.fill(plane, capsule(at(antenna.root), antenna.radius, at(antenna.end), antenna.radius), antennaColor);
  }
  stage.fill(plane, dome, paint);
  for (const { x, y, radius } of CHEEKS) stage.fill(plane, dome, { center: [x, y], radius, stops: CHEEK });
  for (const side of [-1, 1]) {
    const eye = rotated(within(plane, middle + side * EYE.x, EYE.y), -side * EYE.lean);
    stage.fill(within(eye, 0, 0, EYE.width, EYE.height), DISC, BLACK);
    stage.fill(within(plane, middle + side * (EYE.x + GLINT.x), EYE.y + GLINT.y, GLINT.radius), DISC, GLINT.color);
  }
}

/** Two drops, a small one in front of a large one: Firebase. */
const DROPS = {
  outline: parsePath(
    "M22 7.3L29.2 15.9C31 18.1 31.9 19.9 31.9 22.9C31.9 28.6 27.6 32.7 22 32.7C16.4 32.7 12 28.6 12 23C12 21.2 12.4 19.8 13.1 18.4"
    + "C18.3 16.9 23.4 20.4 23.2 25.6C23.1 28.5 20.6 31.1 17.6 31.7M28 30.9C21.6 28.5 17 23.5 17 16.9C17 13.1 19 9.9 22 7.3L24 9.7",
  ),
  line: 1.82,
  paint: { from: [17.9, 24.9], to: [27.8, 14.6], stops: BLUES } satisfies Paint,
};

export const drawDrops = (stage: Stage, plane: Plane): void =>
  stage.stroke(plane, DROPS.outline, DROPS.line, DROPS.paint, 1, "butt", "miter");

/** A half peeled banana and a star: Nano Banana. */
const BANANA = {
  outline: parsePath(
    "M16.7 25.6C14.3 22.6 12.9 18.6 12.9 15.2C12.9 13 13.9 12.3 15.2 12.3C18 12.3 20 17.2 20.2 21.9"
    + "M16.7 25.6C18 22.9 20.3 21.9 22.4 22C24.9 22.1 26 24.4 26 28C26 29.6 25.6 30.3 24.9 30.3C23.2 30.3 22.6 26.9 16.9 26.7"
    + "C10.4 26.9 9.9 30.3 8.1 30.3C7.4 30.3 7 29.6 7 28C7 24.4 8.2 22.1 11 22C13.3 21.9 15.5 22.9 16.7 25.6"
    + "M13.6 27.4C12.9 30.6 11.6 32.9 10 34.4L10.8 35.4C16.4 35.7 19.6 32.6 19.7 27.4",
  ),
  line: 2.3,
  star: star(27.96, 14.14, 5.7),
  paint: { from: [11.5, 28.5], to: [26.9, 14.8], stops: BLUES } satisfies Paint,
};

export function drawBanana(stage: Stage, plane: Plane): void {
  stage.stroke(plane, BANANA.outline, BANANA.line, BANANA.paint);
  stage.fill(plane, BANANA.star, BANANA.paint);
}

/** Five bars of a sound wave and a star. */
const VOICE = {
  bars: [[5.5, 2.3], [10.1, 5.2], [14.65, 18.1], [19.3, 10.4], [23.8, 4.1]].flatMap(([x, height]) =>
    rect(x - 1.1, 24.3 - height / 2, 2.2, height)),
  star: star(23.5, 15.8, 4.6),
  paint: { from: [13.2, 29.6], to: [23.7, 20.6], stops: BLUES } satisfies Paint,
};

export function drawVoice(stage: Stage, plane: Plane): void {
  stage.fill(plane, VOICE.bars, VOICE.paint);
  stage.fill(plane, VOICE.star, VOICE.paint);
}
