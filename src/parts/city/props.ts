/** Life in the city: the ground it stands on at both sides, bicycles and people. */
import type { Vec2, Vec3 } from "../../engine/geometry.ts";
import { LEFT_FLOOR } from "./academy.ts";
import { ARENA_FLOOR, onTheSeats } from "./arena.ts";
import { RIGHT_FLOOR } from "./hangar.ts";
import type { Material } from "./materials.ts";
import { HORIZON, PITCH, UPRIGHT } from "./camera.ts";
import { add, scaled, unit, WORLD, type Solid } from "./solid.ts";

/** Lawns with a kerb around them. The far sides are behind the buildings. */
const LEFT_LAWN: readonly Vec2[] = [
  [-6, -42.8], [0.5, -34.1], [6.5, -26], [12.5, -19.2], [17.5, -14.4], [21.9, -11.3], [25, -10.2], [28.1, -10.1], [32, -11.2], [37.5, -14], [44.5, -21], [51.9, -29.6], [59, -37], [70, -49.1], [70, -120], [-6, -120],
];
const LEFT_PAVEMENT: readonly Vec2[] = [
  [-6, -53.6], [0.5, -45.8], [6.5, -38.8], [12.5, -32.1], [16.5, -26.5], [20, -22.7], [23, -21.5], [26, -21.5], [30, -22.6], [34.4, -25], [42.2, -32.9], [51.9, -43.7], [58, -49.9], [69, -61], [69, -119], [-6, -119],
];
const RIGHT_LAWN: readonly Vec2[] = [
  [128, -57], [141.5, -45.9], [151.5, -38], [168.5, -22], [180, -11.2], [184, -8.4], [187.5, -6.7], [190.5, -6.3], [193.5, -7], [197, -9.5], [204, -17], [214, -30], [214, -120], [128, -120],
];
const KERB = { width: 0.55, drop: 0.12 };

export function layGround(solid: Solid): void {
  for (const lawn of [LEFT_LAWN, RIGHT_LAWN]) {
    solid.prism(WORLD, widened(lawn, KERB.width + 0.9), 0, LEFT_FLOOR - KERB.drop, "kerb");
    solid.prism(WORLD, lawn, 0, LEFT_FLOOR, "grass");
  }
  solid.prism(WORLD, LEFT_PAVEMENT, LEFT_FLOOR, LEFT_FLOOR + 0.05, "pavement");
}

/** The outline pushed towards the viewer, which is the only side of it that shows. */
const widened = (outline: readonly Vec2[], by: number): Vec2[] => outline.map(([x, z]) => [x, z + by]);

/** The spot on a floor that shows at (x, down) in the picture. */
const standing = (x: number, down: number, floor: number): Vec3 => [x, floor, (down - HORIZON + UPRIGHT * floor) / PITCH];

/** Where the feet are in the picture, and on which floor; how tall; colours of the coat and of the legs. */
type Person = readonly [x: number, down: number, floor: number | "seats", height: number, coat: Material, legs: Material];

const FRONT = ARENA_FLOOR;
const PEOPLE: readonly Person[] = [
  [70.4, 332.8, FRONT, 4.6, "salmon", "night"],
  [76.2, 334.8, FRONT, 4, "yellow", "white"],
  [79.5, 334.6, FRONT, 4, "salmon", "sand"],
  [85.5, 332.4, FRONT, 4, "red", "night"],
  [86.2, 336, FRONT, 2.9, "salmon", "night"],
  [87.5, 336.2, FRONT, 1.9, "red", "night"],
  [89.2, 334.4, FRONT, 3.3, "yellow", "sand"],
  [90.2, 331.6, FRONT, 3, "mauve", "night"],
  [92.7, 334.4, FRONT, 3, "blue", "white"],
  [95.6, 333.6, FRONT, 3.2, "sand", "yellow"],
  [96.9, 335.4, FRONT, 3.8, "white", "night"],
  [99.1, 336.2, FRONT, 5.2, "salmon", "night"],
  [104.4, 334.4, FRONT, 4.3, "salmon", "night"],
  [108.7, 336, FRONT, 3.4, "red", "salmon"],
  [111.6, 333.4, FRONT, 3.2, "red", "night"],
  [115.3, 334.2, FRONT, 3.9, "lime", "yellow"],
  [119.2, 334.4, FRONT, 4, "white", "sand"],
  [120.3, 333.8, FRONT, 4.2, "salmon", "white"],
  [125.3, 333.1, FRONT, 4.7, "yellow", "night"],
  [127.4, 330.3, FRONT, 2.1, "mauve", "mauve"],
  [130.8, 331.6, FRONT, 3.1, "mint", "white"],
  [80.3, 312.6, "seats", 3.6, "red", "night"],
  [84, 311.5, "seats", 2.4, "lime", "night"],
  [88.3, 311, "seats", 2.2, "salmon", "mauve"],
  [91.6, 311.2, "seats", 3.6, "yellow", "yellow"],
  [98.7, 310.8, "seats", 4, "red", "night"],
  [109.3, 311, "seats", 2.8, "yellow", "night"],
  [105.4, 313.2, "seats", 3, "blue", "white"],
  [112.5, 311.8, "seats", 2, "night", "night"],
  [115.3, 311.2, "seats", 3.2, "salmon", "red"],
  [116.4, 311.8, "seats", 1.8, "salmon", "salmon"],
  [156.1, 319.4, RIGHT_FLOOR, 1.8, "salmon", "night"],
  [159.2, 320.2, RIGHT_FLOOR, 3.5, "sand", "white"],
  [161.6, 318.2, RIGHT_FLOOR, 2.3, "white", "white"],
  [163.4, 318.2, RIGHT_FLOOR, 3.2, "white", "sand"],
  [167.1, 320.3, RIGHT_FLOOR, 4, "white", "mint"],
  [170.8, 320.8, RIGHT_FLOOR, 3.6, "red", "sand"],
];

/** The row of the stands that shows at a spot in the picture, found by going down from the top one. */
function amongSeats(x: number, down: number): Vec3 {
  for (let floor = ARENA_FLOOR + 10.4; floor > ARENA_FLOOR; floor -= 0.05) {
    const at = standing(x, down, floor);
    if (onTheSeats(x, at[2]) >= floor) return at;
  }
  return standing(x, down, ARENA_FLOOR);
}

/** A figure as simple as a peg: two legs, a coat, arms held out a little, and a head. */
function stand(solid: Solid, [x, down, floor, height, coat, legs]: Person, i: number): void {
  const at = floor === "seats" ? amongSeats(x, down) : standing(x, down, floor);
  const part = (dx: number, dy: number, dz = 0): Vec3 => add(at, [dx * height, dy * height, dz * height]);
  const stride = i % 3 === 0 ? 0.1 : 0.05;
  solid.bar(legs, part(-stride, 0), part(-0.04, 0.46), 0.05 * height, 0.07 * height);
  solid.bar(legs, part(stride, 0, 0.05), part(0.04, 0.46), 0.05 * height, 0.07 * height);
  solid.ellipsoid(coat, part(0, 0.6), [0.13 * height, 0.22 * height, 0.1 * height], 6);
  const lift = [0.42, 0.55, 0.78][i % 3];
  solid.bar(coat, part(-0.1, 0.72), part(-0.2, 0.42), 0.04 * height);
  solid.bar(coat, part(0.1, 0.72), part(0.21, lift), 0.04 * height);
  solid.ellipsoid("salmon", part(0, 0.9), [0.085 * height, 0.1 * height, 0.085 * height], 6);
}

interface Bicycle {
  /** Where the wheels touch the ground, in the picture. */
  readonly front: Vec2;
  readonly back: Vec2;
  readonly wheel: number;
  readonly frame: Material;
  readonly saddle: Material;
  readonly crate?: boolean;
}

const BICYCLES: readonly Bicycle[] = [
  { front: [14.5, 323.5], back: [21.6, 325], wheel: 2.55, frame: "yellow", saddle: "yellow", crate: true },
  { front: [42.1, 324.3], back: [35.8, 325.4], wheel: 2.2, frame: "lime", saddle: "night" },
  { front: [48.1, 322.4], back: [44.4, 323.4], wheel: 2.1, frame: "red", saddle: "red" },
  { front: [2.1, 319.3], back: [-4, 318], wheel: 1.9, frame: "salmon", saddle: "salmon" },
];
const SPOKES = 10;

function park(solid: Solid, { front, back, wheel, frame, saddle, crate }: Bicycle): void {
  const floor = LEFT_FLOOR + 0.05;
  const [f, b] = [standing(...front, floor), standing(...back, floor)].map((p) => add(p, [0, wheel, 0]));
  const ahead = unit([f[0] - b[0], 0, f[2] - b[2]]);
  /** A point of the bicycle: steps ahead of its back hub as a share of its length, and up from there in wheels. */
  const at = (along: number, up: number): Vec3 =>
    add(add(b, scaled([f[0] - b[0], 0, f[2] - b[2]], along)), [0, up * wheel, 0]);
  for (const hub of [f, b]) {
    const rim = (i: number, r: number): Vec3 => {
      const turn = (2 * Math.PI * i) / SPOKES / 2;
      return add(hub, [ahead[0] * r * Math.cos(turn), r * Math.sin(turn), ahead[2] * r * Math.cos(turn)]);
    };
    for (let i = 0; i < 2 * SPOKES; i++) {
      solid.bar("tyre", rim(i, wheel * 0.94), rim(i + 1, wheel * 0.94), 0.16);
      if (i % 2 === 0) solid.bar("metal", hub, rim(i, wheel * 0.9), 0.035, 0.035, 4);
    }
  }
  const tubes: ReadonlyArray<readonly [Vec3, Vec3, number]> = [
    [at(0, 0), at(0.36, -0.1), 0.2], [at(0.36, -0.1), at(0.28, 1.15), 0.3], [at(0, 0), at(0.28, 1), 0.18],
    [at(0.36, -0.1), at(0.8, 0.75), 0.42], [at(0.3, 0.55), at(0.8, 0.95), 0.36], [at(1, 0), at(0.8, 1.35), 0.26],
  ];
  for (const [from, to, radius] of tubes) solid.bar(frame, from, to, radius, radius, 8);
  solid.ellipsoid(saddle, at(0.27, 1.25), [0.75, 0.26, 0.6], 6);
  solid.bar(saddle, add(at(0.8, 1.4), [-ahead[2] * 0.9, 0, ahead[0] * 0.9]), add(at(0.8, 1.4), [ahead[2] * 0.9, 0, -ahead[0] * 0.9]), 0.14);
  if (!crate) return;
  const [middle, half] = [at(1.02, 1.75), 0.95];
  const corner = (a: number, c: number, up: number): Vec3 =>
    add(middle, [ahead[0] * a - ahead[2] * c, up, ahead[2] * a + ahead[0] * c]);
  solid.prism(corner, [[-half, -half], [half, -half], [half, half], [-half, half]], -1.6, 1.3, "crate");
}

export function peopleAndBicycles(solid: Solid): void {
  PEOPLE.forEach((person, i) => stand(solid, person, i));
  for (const bicycle of BICYCLES) park(solid, bicycle);
}
