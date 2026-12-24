/**
 * The light inside the dialog: folds of blue, violet, red, yellow and green that rise from its bottom edge and die out
 * halfway up. Each fold is painted over the ones before it, with an edge of its own softness on its left.
 */
import { localScale, type Plane, type Vec2 } from "../../engine/geometry.ts";
import { curve, rect, type Path } from "../../engine/path.ts";
import type { Paint, Stage } from "../../engine/stage.ts";
import { BLACK } from "../../palette.ts";

/** Every colour is black at the top height and has these four values further down, in units of the dialog. */
const HEIGHTS = [240, 265, 290, 315, 347] as const;
type Colors = readonly [string, string, string, string];

interface Fold {
  readonly outline: readonly Vec2[];
  readonly blur: number;
  readonly colors: Colors;
}

const GROUND: Colors = ["#00050c", "#030d1b", "#091a33", "#16376a"];

/** What lies right of a fold's edge: far enough that the end is never seen. */
const RIGHT: readonly Vec2[] = [[600, 390], [600, 200]];

const FOLDS: readonly Fold[] = [
  {
    outline: [
      [73, 325], [101, 310], [118, 302], [141, 287], [123, 276], [105, 269], [103, 250], [100, 200], [600, 200], [600, 390],
      [195, 390], [187, 347], [175, 338], [143, 321], [97, 337],
    ],
    blur: 3.5,
    colors: ["#080307", "#190c13", "#1b172d", "#0e3566"],
  },
  {
    outline: [[128, 200], [144, 291], [199, 303], [260, 306], [299, 343], [295, 390], ...RIGHT],
    blur: 58,
    colors: ["#000000", "#000000", "#4f001a", "#7a2d59"],
  },
  {
    outline: [[189, 200], [207, 286], [238, 299], [264, 316], [292, 323], [319, 335], [325, 345], [325, 390], ...RIGHT],
    blur: 4,
    colors: ["#070100", "#110103", "#2b0210", "#610025"],
  },
  {
    outline: [[218, 200], [234, 292], [272, 309], [303, 316], [334, 336], [365, 325], [339, 390], ...RIGHT],
    blur: 17,
    colors: ["#000300", "#110801", "#1c1c00", "#565002"],
  },
  {
    outline: [[320, 200], [342, 271], [364, 291], [394, 303], [418, 321], [409, 331], [409, 343], [407, 390], ...RIGHT],
    blur: 3,
    colors: ["#030900", "#010c08", "#022f00", "#054d00"],
  },
  {
    outline: [
      [340, 200], [362, 272], [404, 286], [387, 333], [425, 312], [425, 345], [396, 351], [411, 390], ...RIGHT,
    ],
    blur: 17,
    colors: ["#00070f", "#050d17", "#000c26", "#1b3d4f"],
  },
];

/** The light keeps clear of the upper corners. */
const DOME: Fold = {
  outline: [
    [-60, 339], [-35, 302], [11, 291], [48, 271], [100, 232], [202, 239], [348, 264], [430, 264], [497, 268], [531, 290],
    [560, 341], [620, 360], [620, 190], [-60, 190],
  ],
  blur: 16.8,
  colors: [BLACK, BLACK, BLACK, BLACK],
};

/** A dark crease on the far left. */
const CREASE: Fold = {
  outline: [[-60, 342], [-2, 336], [24, 318], [38, 305], [44, 294], [30, 290], [9, 299], [-19, 311], [-60, 320]],
  blur: 2,
  colors: [BLACK, BLACK, "#010307", "#070d1b"],
};

/** Paints the light over everything inside `outline`. */
export function drawInnerGlow(stage: Stage, plane: Plane, outline: Path, gain: number): void {
  stage.clipped(plane, outline, () => stage.layer({ alpha: gain, mode: "lighter" }, (on) => {
    on.fill(plane, rect(-60, 190, 680, 200), rising(GROUND));
    for (const fold of [...FOLDS, DOME, CREASE]) drawFold(on, plane, fold);
  }));
}

function drawFold(stage: Stage, plane: Plane, { outline, blur, colors }: Fold): void {
  stage.glow({ spread: blur * localScale(plane, [0, 0]), covers: true }, (on) =>
    on.fill(plane, curve(outline, true), rising(colors)));
}

const rising = (colors: Colors): Paint => {
  const [top, bottom] = [HEIGHTS[0], HEIGHTS[HEIGHTS.length - 1]];
  return {
    from: [0, top], to: [0, bottom],
    stops: HEIGHTS.map((y, i) => [(y - top) / (bottom - top), [BLACK, ...colors][i]] as const),
  };
};
