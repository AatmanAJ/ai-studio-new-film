/** What the miniature city is made of: matt, softly coloured surfaces, a few of them with a pattern. */
import type { Vec3 } from "../../engine/geometry.ts";
import { noise, rough } from "./noise.ts";

/** Share of red, green and blue light that a surface gives back. */
export type Tint = Vec3;

export interface Surface {
  readonly tint: Tint | ((x: number, y: number, z: number) => Tint);
  /** Share of the sunlight that comes through from behind. Leaves are never quite dark. */
  readonly through?: number;
}

const toLinear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const tint = (hex: string): Tint =>
  [toLinear(parseInt(hex.slice(1, 3), 16) / 255), toLinear(parseInt(hex.slice(3, 5), 16) / 255), toLinear(parseInt(hex.slice(5, 7), 16) / 255)];
const mix = (a: Tint, b: Tint, t: number): Tint => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Two colours in soft patches, `size` units across. */
function patchy(dark: string, light: string, size: number, through = 0): Surface {
  const [from, to] = [tint(dark), tint(light)];
  return { through, tint: (x, y, z) => mix(from, to, Math.min(1, Math.max(0, 2 * rough(x / size, y / size, z / size) - 0.5))) };
}

const plain = (hex: string): Surface => ({ tint: tint(hex) });

export const SURFACES = {
  brick: plain("#a78068"),
  oldBrick: plain("#86604f"),
  trim: plain("#a89691"),
  roof: plain("#9e9da2"),
  parapet: plain("#868d96"),
  stone: plain("#979da4"),
  concrete: plain("#9aa0a4"),
  seats: plain("#a8a9ab"),
  glass: plain("#475f80"),
  frame: plain("#8a9fb0"),
  dark: plain("#343b45"),
  void: plain("#07090c"),
  slate: plain("#2b323b"),
  hangar: plain("#afb2b9"),
  door: plain("#a9abb2"),
  stripe: plain("#527499"),
  pavement: plain("#a7a39d"),
  kerb: plain("#aeb3a8"),
  wall: plain("#7f8d74"),
  grass: patchy("#6b7a4e", "#83905f", 3),
  islandGrass: { tint: islandLawn },
  indoors: { tint: goingDark, through: 0.5 },
  cloud: { tint: tint("#bdc2c8"), through: 0.17 },
  leaves: patchy("#637d44", "#8fa968", 1.2, 0.05),
  bush: patchy("#475f32", "#69874a", 1.2, 0.25),
  pine: patchy("#3d552d", "#718f4d", 0.8, 0.1),
  darkPine: patchy("#283c2a", "#4f6843", 0.7, 0.14),
  trunk: plain("#43473f"),
  mountain: { tint: mountainside, through: 0.15 },
  crate: plain("#4f5052"),
  twig: plain("#8f989d"),
  flag: plain("#c4574a"),
  metal: plain("#a9adae"),
  tyre: plain("#3a4147"),
  yellow: plain("#b5932c"),
  lime: plain("#9b9a2f"),
  red: plain("#832d27"),
  salmon: plain("#a06150"),
  sand: plain("#ac915e"),
  white: plain("#afafac"),
  blue: plain("#64748c"),
  mauve: plain("#716473"),
  mint: plain("#869c88"),
  night: plain("#2c2d31"),
} satisfies Readonly<Record<string, Surface>>;

export type Material = keyof typeof SURFACES;

/** The lawn round the theatre: light on the side of the sun, darker towards the right from the first x to the second, and where it falls away to the kerb. */
const ISLAND_LIGHT = [tint("#7a8956"), tint("#98a572")] as const;
const ISLAND_DARK = [tint("#4c5a3a"), tint("#606d47")] as const;
const ISLAND_SHADE = [70, 128] as const;
const ISLAND_EDGE = { x: 99.1, from: 35, to: 41, dark: 0.55 } as const;

function islandLawn(x: number, y: number, z: number): Tint {
  const patch = Math.min(1, Math.max(0, 2 * rough(x / 3, y / 3, z / 3) - 0.5));
  const shade = Math.min(1, Math.max(0, (x - ISLAND_SHADE[0]) / (ISLAND_SHADE[1] - ISLAND_SHADE[0])));
  const { from, to, dark } = ISLAND_EDGE;
  const edge = dark * Math.min(1, Math.max(0, (Math.hypot(x - ISLAND_EDGE.x, z) - from) / (to - from)));
  return mix(mix(ISLAND_LIGHT[0], ISLAND_LIGHT[1], patch), mix(ISLAND_DARK[0], ISLAND_DARK[1], patch), Math.max(shade, edge));
}

const MEADOW = [tint("#5f7439"), tint("#7a9052")] as const;
const FOREST = tint("#3a5038");
const SNOW = tint("#b9bdbe");
/** Height at which the snow begins, give or take what the wind did. */
const SNOW_LINE = 23;
/** Right of the peak the snow lies deeper: this much more for each unit. */
const LEAN = 0.09;
const PEAK_AT = 155.8;
/** From the first x to the second the meadow gives way to forest. */
const FOREST_EDGE = [147, 169] as const;

function mountainside(x: number, y: number, z: number): Tint {
  const speckle = noise(x / 0.35, y / 0.35, z / 0.35);
  const clumps = rough(x / 2.2, y / 2.2, z / 2.2);
  const green = mix(MEADOW[0], MEADOW[1], noise(x / 5, y / 5, z / 5));
  const trees = Math.min(1, Math.max(0, (x - FOREST_EDGE[0]) / (FOREST_EDGE[1] - FOREST_EDGE[0]) + 0.05 * (y - SNOW_LINE) + 1.6 * (clumps - 0.5)));
  const wooded = mix(green, FOREST, trees * (0.7 + 0.6 * (speckle - 0.5)));
  const drift = y + 15 * (clumps - 0.5) + 6 * (speckle - 0.5) - SNOW_LINE + (x - PEAK_AT) * LEAN;
  return mix(wooded, SNOW, Math.min(1, Math.max(0, 0.5 + drift * 0.24)));
}

/** The doorway of the hall runs through this point, and this is the way in. The lawn is lost in the dark this far behind it. */
const DOORWAY = { x: 150, z: -47.6, into: [0.673, -0.74], light: 3, dark: 19 } as const;
const LAWN = tint("#73894c");
const DARK = tint("#07090c");

function goingDark(x: number, _y: number, z: number): Tint {
  const into = (x - DOORWAY.x) * DOORWAY.into[0] + (z - DOORWAY.z) * DOORWAY.into[1];
  const share = Math.min(1, Math.max(0, (into - DOORWAY.light) / (DOORWAY.dark - DOORWAY.light)));
  return mix(LAWN, DARK, Math.sqrt(share));
}
