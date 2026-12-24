/**
 * The colours of the composer's rim while the request is written. A loop of 24 colours runs outward from a seam in the
 * panel, to the left and to the right of it, like a ramp that is mirrored there.
 */
import { mixColor, withAlpha } from "../../engine/color.ts";
import { progress } from "../../engine/ease.ts";
import type { Paint, Stops } from "../../engine/stage.ts";
import { BLACK } from "../../palette.ts";
import type { Halo, RimPaint } from "../../parts/composer.ts";

export const PANEL_WIDTH = 1540.7;

/** Yellow, a brown gap, red, a black gap, green. */
const LINE = [
  "#fbee16", "#fff31b", "#f7c820", "#ac800b", "#653d0d", "#632507", "#9a2a0e", "#d13d20",
  "#d84b33", "#b64339", "#662f31", "#24151a", "#09090b", "#030806", "#07190f", "#0f371f",
  "#1d713a", "#2bb059", "#34ce67", "#34c964", "#3aa94e", "#578f35", "#a49e23", "#efcd23",
];
/** The light behind it is the same loop, purer. */
const LIGHT = [
  "#d7d103", "#eddb05", "#d19c05", "#855a03", "#4b2f04", "#421202", "#891702", "#d3320c",
  "#de401d", "#ac3124", "#411c22", "#080610", "#000000", "#000304", "#010d07", "#02100d",
  "#086326", "#15c14d", "#15d758", "#13c44e", "#159935", "#2c6e1a", "#9d8307", "#f8cc05",
];
/** A narrow bright halo that hugs the line, a softer one, and a faint one that reaches far. */
const HALOS: readonly Halo[] = [
  { spread: 2.69, width: 2, gain: 0.5 },
  { spread: 12.03, width: 8, gain: 0.321 },
  { spread: 67.6, width: 60, gain: 0.2525 },
];
/** Panel units that one round of the loop takes, and how far it runs in a frame. */
const LOOP = 1548.5;
const DRIFT = 6.18;

export interface Seam {
  /** Where it crosses the middle of the panel's height, and how far it leans to the left on the way down. */
  readonly x: number;
  readonly lean: number;
  /** How much closer together the colours are than usual. */
  readonly pace: number;
  /** The frame on which the loop's first colour comes out of the seam. */
  readonly from: number;
  /** Colours before this place in the loop, counted from the first colour, stay black. */
  readonly darkBefore?: number;
}

/** Further from the seam than the panel reaches. */
const REACH = 1100;

/**
 * The red that comes out of the seam while the second line is typed is black at first, lights up blue and turns red.
 * By place in the loop, counted back from the first colour.
 */
const DAWN = { dark: 1379, blue: 1383.5, red: 1390.5 };
const DAWN_BLUE: Readonly<Record<number, string>> = { [-16]: "#4579e1", [-15]: "#3a66bd", [-14]: "#213969", [-13]: "#0c1425" };

function colorAt(loop: readonly string[], place: number, frame: number): string {
  const color = loop[((place % loop.length) + loop.length) % loop.length];
  const blue = DAWN_BLUE[place];
  if (blue === undefined) return color;
  if (frame < DAWN.blue) return mixColor(BLACK, blue, progress(frame, DAWN.dark, DAWN.blue));
  return mixColor(blue, color, progress(frame, DAWN.blue, DAWN.red));
}

/** The colours from the seam (0) to `REACH` (1). */
function outward(loop: readonly string[], frame: number, seam: Seam, { squeeze }: RimState): Stops {
  const { x, pace, from, darkBefore = -Infinity } = seam;
  const step = LOOP / loop.length;
  const drift = DRIFT * (frame - from);
  const end = PANEL_WIDTH - x;
  const placeAt = (distance: number): number => ((end + (distance - end) * squeeze) * pace - drift) / step;
  const distanceOf = (place: number): number => end + ((place * step + drift) / pace - end) / squeeze;
  const colorOf = (place: number): string => (place < darkBefore ? BLACK : colorAt(loop, place, frame));
  const at = (distance: number): string => {
    const place = placeAt(distance);
    const i = Math.floor(place);
    return mixColor(colorOf(i), colorOf(i + 1), place - i);
  };
  const first = Math.floor(placeAt(0)) + 1;
  const count = Math.ceil(placeAt(REACH)) - first;
  const inner = Array.from({ length: count }, (_, n) => distanceOf(first + n));
  return [0, ...inner, REACH].map((distance) => [distance / REACH, at(distance)]);
}

export interface RimState {
  /** Below 1 the panel shows through the line, and its light is weaker. */
  readonly strength: number;
  /** How much closer together the colours are than at first. They crowd towards the panel's right end. */
  readonly squeeze: number;
}

export function rimAt(frame: number, height: number, seam: Seam, state: RimState): RimPaint {
  const { x, lean } = seam;
  const [dx, dy] = [REACH / (1 + lean ** 2), (REACH * lean) / (1 + lean ** 2)];
  const mirrored = (loop: readonly string[], alpha: number): Paint => {
    const right = outward(loop, frame, seam, state).map(([d, color]) => [d, withAlpha(color, alpha)] as const);
    const left = right.slice(1).reverse();
    return {
      from: [x - dx, height / 2 - dy],
      to: [x + dx, height / 2 + dy],
      stops: [...left.map(([d, c]) => [(1 - d) / 2, c] as const), ...right.map(([d, c]) => [(1 + d) / 2, c] as const)],
    };
  };
  return { line: mirrored(LINE, state.strength), light: mirrored(LIGHT, 1), halos: HALOS };
}
