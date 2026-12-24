/**
 * The account picture in the expense app: a black-and-white studio portrait of nobody. The face is invented and drawn
 * from scratch, in shapes and gradients, to read as a photograph at the size of a thumbnail.
 */
import { withAlpha } from "../engine/color.ts";
import { localScale, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { circle, line, mapped, parsePath, type Path } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage } from "../engine/stage.ts";

/** Everything below is in units of the picture's radius, with the origin at its centre. */
const FRAME: Path = circle(0, 0, 1);
const BACKDROP: Path = circle(0, 0, 1.2);

/** Mirrors a path about the middle of the face. */
const MIDDLE = 0.06;
const mirrored = (path: Path): Path => mapped(path, (x, y) => [2 * MIDDLE - x, y]);

const HAIR_BEHIND = parsePath(
  "M.04 -.93C-.32 -.93 -.53 -.68 -.55 -.3C-.57 .1 -.62 .45 -.72 1H.86C.76 .5 .68 .1 .65 -.3C.63 -.68 .4 -.93 .04 -.93Z",
);
const NECK = parsePath("M-.11 .2V.6Q-.13 .7 -.26 .78L.06 1.1L.38 .78Q.25 .7 .23 .6V.2Z");
const SWEATER = parsePath("M-1 1.1V.86Q-.6 .72 -.3 .68Q-.12 .86 .06 .86T.42 .68Q.72 .72 1.1 .86V1.1Z");
const FACE = parsePath("M.06 -.7C-.18 -.7 -.31 -.5 -.31 -.2C-.31 .08 -.2 .3 -.07 .42Q.06 .52 .19 .42C.32 .3 .43 .08 .43 -.2C.43 -.5 .3 -.7 .06 -.7Z");

/** One side of the parted hair, falling past the cheek to the shoulder. */
const HAIR_FRONT = parsePath(
  "M.07 -.9C-.3 -.93 -.5 -.6 -.5 -.2C-.5 .2 -.56 .6 -.64 1H-.2C-.2 .75 -.25 .5 -.3 .25C-.33 .05 -.33 -.12 -.28 -.3C-.22 -.5 -.08 -.62 .07 -.7Z",
);
const STRANDS: readonly Path[] = [
  parsePath("M.02 -.84C-.24 -.78 -.42 -.52 -.43 -.18C-.43 .2 -.46 .55 -.53 .95"),
  parsePath("M.03 -.78C-.18 -.7 -.35 -.46 -.37 -.16C-.38 .16 -.36 .5 -.4 .95"),
  parsePath("M.04 -.74C-.12 -.66 -.28 -.44 -.32 -.2C-.35 .1 -.29 .5 -.28 .95"),
];

const BROW = parsePath("M-.225 -.218Q-.16 -.282 -.01 -.238L-.012 -.212Q-.14 -.248 -.225 -.218Z");
const EYE = parsePath("M-.198 -.13Q-.12 -.182 -.035 -.115Q-.115 -.082 -.198 -.13Z");
const LASHES = parsePath("M-.208 -.132Q-.12 -.186 -.034 -.117");
const IRIS: Vec2 = [-0.112, -0.133];
const NOSE = parsePath("M.115 -.1C.1 .02 .15 .1 .115 .135Q.06 .155 .01 .135");
const NOSTRIL = parsePath("M-.005 .13Q.02 .112 .045 .138Q.02 .148 -.005 .13Z");
const UPPER_LIP = parsePath("M-.085 .238Q.02 .22 .06 .232Q.1 .22 .205 .238Q.06 .292 -.085 .238Z");
const LOWER_LIP = parsePath("M-.085 .238Q.06 .292 .205 .238Q.15 .32 .06 .32T-.085 .238Z");

/** How the light runs down a strand: a band at the temple, then brighter towards the ends. */
const SHEEN: Paint = { from: [0, -0.8], to: [0, 1], stops: [[0, "#2a2a2a"], [0.3, "#545454"], [0.55, "#2c2c2c"], [1, "#6e6e6e"]] };

/** The lens is a little soft, in radii of the picture. */
const SOFTNESS = 0.014;

/** Light or shade that thins out from a point. */
const patch = (center: Vec2, radius: number, color: string, strength: number): Paint => ({
  center, radius, stops: fade(color, strength, 0),
});

/** The picture centred at (x, y) with the given radius, in units of the plane. */
export function drawPortrait(stage: Stage, plane: Plane, x: number, y: number, radius: number): void {
  const own = within(plane, x, y, radius);
  stage.clipped(own, FRAME, () => stage.layer({ blur: SOFTNESS * localScale(own, [0, 0]) }, (on) => {
    on.fill(own, BACKDROP, { center: [0.45, -0.1], radius: 1.5, stops: [[0, "#767676"], [1, "#4a4a4a"]] });
    on.fill(own, HAIR_BEHIND, "#212121");
    drawBody(on, own);
    drawFace(on, own);
    drawFeatures(on, own);
    drawHair(on, own);
  }));
}

function drawBody(stage: Stage, plane: Plane): void {
  stage.fill(plane, NECK, { from: [-0.1, 0], to: [0.3, 0], stops: [[0, "#a6a6a6"], [1, "#6a6a6a"]] });
  // The chin throws a shadow on the neck.
  stage.fill(plane, NECK, { from: [0, 0.42], to: [0, 0.74], stops: fade("#1c1c1c", 0.75, 0) });
  stage.fill(plane, SWEATER, "#171717");
}

function drawFace(stage: Stage, plane: Plane): void {
  stage.fill(plane, FACE, { from: [-0.3, 0], to: [0.44, 0], stops: [[0, "#b9b9b9"], [0.45, "#c6c6c6"], [1, "#8a8a8a"]] });
  stage.fill(plane, FACE, patch([0.02, -0.45], 0.3, "#e2e2e2", 0.7));
  stage.fill(plane, FACE, patch([-0.12, 0.07], 0.2, "#e6e6e6", 0.7));
  stage.fill(plane, FACE, patch([0.25, 0.06], 0.17, "#d6d6d6", 0.6));
  stage.fill(plane, FACE, patch([0.06, 0.4], 0.12, "#dedede", 0.5));
  // The jaw turns away from the light.
  stage.fill(plane, FACE, { center: [0.03, -0.1], radius: 0.62, stops: [[0.6, withAlpha("#3a3a3a", 0)], [1, withAlpha("#3a3a3a", 0.75)]] });
}

function drawFeatures(stage: Stage, plane: Plane): void {
  for (const side of [(p: Path): Path => p, mirrored]) {
    const socket: Vec2 = side === mirrored ? [2 * MIDDLE + 0.12, -0.15] : [-0.12, -0.15];
    stage.fill(plane, FACE, patch(socket, 0.13, "#565656", 0.45));
    stage.fill(plane, side(BROW), "#2a2a2a", 0.85);
    stage.fill(plane, side(EYE), "#cfcfcf");
    stage.fill(plane, side(circle(...IRIS, 0.036)), "#181818");
    stage.stroke(plane, side(LASHES), 0.02, "#151515", 1, "round");
    stage.fill(plane, side(circle(IRIS[0] + 0.012, IRIS[1] - 0.012, 0.009)), "#f2f2f2");
    stage.fill(plane, side(NOSTRIL), "#333333", 0.8);
  }
  stage.stroke(plane, NOSE, 0.03, "#6a6a6a", 0.3, "round");
  stage.stroke(plane, line([0.035, -0.1], [0.04, 0.08]), 0.04, "#ececec", 0.35, "round");
  stage.fill(plane, UPPER_LIP, "#6c6c6c");
  stage.fill(plane, LOWER_LIP, "#949494");
}

function drawHair(stage: Stage, plane: Plane): void {
  for (const [side, sheen] of [[(p: Path): Path => p, 0.75], [mirrored, 0.5]] as const) {
    stage.fill(plane, side(HAIR_FRONT), "#1f1f1f");
    for (const strand of STRANDS) stage.stroke(plane, side(strand), 0.06, SHEEN, sheen, "round");
  }
}
