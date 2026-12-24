/**
 * Where every effect sits. Frames are film frames (29.97 a second) and mark the picture event the sound belongs to; the
 * mixer puts the recording's transient on the exact sample at which that frame appears.
 */
import type { Curve } from "./dsp.ts";
import type { SoundName } from "./recordings.ts";

export interface Effect {
  readonly sound: SoundName;
  readonly frame: number;
  /** Peak level before mastering, in dBFS. */
  readonly level: number;
  /** Counted from 1. */
  readonly take?: number;
  /** Semitones, by varispeed. */
  readonly pitch?: number;
  /** Seconds to keep before the moment that lands on the frame, and seconds in all, when the recording has too much. */
  readonly lead?: number;
  readonly length?: number;
  /** -1 left to 1 right. */
  readonly pan?: number;
  /** Semitones over the sound's own time, on top of `pitch`. */
  readonly bend?: Curve;
  /** dB sent to the concert hall. */
  readonly hall?: number;
}

type Options = Omit<Partial<Effect>, "sound" | "frame" | "level">;

const hit = (sound: SoundName, frame: number, level: number, options: Options = {}): Effect =>
  ({ sound, frame, level, ...options });

interface Run extends Omit<Options, "take" | "pitch" | "pan"> {
  readonly level: number;
  /** Level of the last hit, when the run grows or fades. */
  readonly to?: number;
  /** Semitones of the first and the last hit. */
  readonly pitch?: readonly [from: number, to: number];
  readonly pan?: readonly [from: number, to: number];
  /** The take of the first hit; the others follow. */
  readonly take?: number;
}

/** A run of the same material: a new take for every hit, so no two neighbours are the same recording. */
const run = (sound: SoundName, frames: readonly number[], options: Run): Effect[] => {
  const { level, to = level, pitch = [0, 0], pan = [0, 0], take = 1, ...rest } = options;
  return frames.map((frame, i) => {
    const u = frames.length > 1 ? i / (frames.length - 1) : 0;
    const between = ([a, b]: readonly [number, number]) => a + (b - a) * u;
    return { ...rest, sound, frame, take: take + i, level: between([level, to]), pitch: between(pitch), pan: between(pan) };
  });
};

/** The mouse button goes down, and comes up a little louder an eighth of a second later. */
const click = (down: number, up: number): readonly Effect[] =>
  [hit("click", down, -23, { take: 1 }), hit("click", up, -16, { take: 2 })];

/** Keys under two fingers: strong strokes, and the light ones and returns between them. */
const typing = (level: number, strong: readonly number[], light: readonly number[]): readonly Effect[] => [
  ...run("key", strong, { level, length: 0.055, pan: [-0.08, 0.08] }),
  ...run("key", light, { level: level - 8, length: 0.04, pitch: [2, 3], take: 4, pan: [0.1, -0.05] }),
  ...run("tick", strong.filter((_, i) => i % 4 === 0), { level: -35 }),
];

/** The singing glass tuned to the score's A: a second one below it is an E. */
const CHIME_A = 6.4;
const CHIME_E = 1.4;

const OPENING: readonly Effect[] = [
  // The line turns white, the symbol springs in and the wordmark unfolds from it.
  hit("tick", 16, -30),
  hit("pip", 16, -25, { take: 2, pitch: 5, hall: -14 }),
  ...run("latch", [41, 44, 46], { level: -37, pitch: [4, 7], pan: [-0.1, 0.1] }),
  ...run("bubble", [55, 57], { level: -23, to: -21, pitch: [2, 5], hall: -14 }),
  hit("drip", 59, -25, { take: 3, pitch: 7, length: 0.07, hall: -18 }),
  // Letters vanish and coloured dots roll up to the lens.
  ...run("pebble", [93, 95], { level: -24, to: -27, pitch: [-3, -1], pan: [-0.4, -0.3], hall: -16 }),
  ...run("pip", [97, 101], { level: -26, to: -28, take: 3, pitch: [2, 5], pan: [-0.2, -0.1], hall: -16 }),
  ...run("bubble", [104, 107], { level: -30, to: -33, take: 2, pitch: [4, 1], pan: [0, 0.1], hall: -16 }),
  ...run("blob", [111, 114], { level: -22, pitch: [5, 1], pan: [0.35, 0.1], hall: -14 }),
  ...run("drip", [116, 118, 120], { level: -24, to: -29, take: 1, pitch: [6, 9], pan: [0.2, -0.1], hall: -12 }),
  ...run("clink", [114, 118], { level: -31, pitch: [5, 9], length: 0.08, pan: [0.3, 0] }),
  hit("thump", 118, -29, { pitch: 3 }),
  ...run("glint", [121, 122, 124], { level: -34, to: -40, take: 4, pan: [-0.5, 0.5] }),
];

const ORBIT: readonly Effect[] = [
  // "Connect" falls back into space as its orbit opens.
  hit("shimmer", 160, -34, { pitch: -5, lead: 0.9, hall: -8 }),
  hit("boom", 138, -16, { pitch: -4, length: 0.65 }),
  hit("chime", 153, -34, { pitch: CHIME_A, length: 0.5, bend: [[0, -5], [0.3, 0]], pan: 0.2, hall: -10 }),
  hit("harp", 156, -42, { pitch: 2, length: 0.7, hall: -10 }),
  // Three apps fly in and dock.
  hit("latch", 164, -25, { take: 2, pan: -0.35 }),
  ...run("drip", [167, 170], { level: -20, take: 1, pitch: [4, 7], pan: [0.3, -0.2], hall: -14 }),
  ...run("bubble", [168, 171], { level: -29, take: 4, pitch: [3, 6], pan: [-0.1, 0.1] }),
  hit("cork", 172, -21, { take: 2, pan: 0.15 }),
  hit("tick", 176, -24, { pan: 0.25 }),
  ...run("glint", [185, 190], { level: -41, take: 1, pan: [0.4, 0.6] }),
  ...run("bell", [196, 201, 207], { level: -42, pitch: [-7, -2], pan: [0.2, 0.5], hall: -8 }),
  // The orbit closes and everything rushes to the middle.
  hit("surf", 233, -37, { length: 1.5, hall: -14 }),
  hit("air", 233, -31, { pitch: 3 }),
  hit("boom", 218, -25, { take: 2, pitch: -2, length: 0.9 }),
  hit("harp", 230, -35, { take: 2, length: 1.1, pan: 0.1, hall: -12 }),
  ...run("glass", [224, 227, 230, 233, 234], { level: -31, to: -34, pitch: [-9, -2], pan: [-0.45, 0.45], length: 0.07, hall: -14 }),
  ...run("clink", [237, 240, 243], { level: -28, to: -30, pitch: [2, 0], pan: [0.4, 0.1], length: 0.1 }),
  ...run("clink", [244, 245], { level: -31, to: -32, take: 4, pitch: [-5, -9], pan: [0, -0.1], length: 0.1 }),
  // It lands as a flat mark on the first kick drum.
  hit("latch", 248, -22, { take: 1 }),
  hit("glint", 252, -30, { take: 5, hall: -12 }),
];

const PROMPT: readonly Effect[] = [
  // The mark splits into two trails of light, and the trails draw the prompt box.
  ...run("glass", [283, 288, 293], { level: -34, pitch: [-9, -2], pan: [-0.35, 0.2], length: 0.07, hall: -12 }),
  hit("pip", 285, -32, { take: 2, pitch: 4, pan: -0.2, length: 0.075, hall: -12 }),
  hit("drip", 291, -32, { take: 2, pitch: 9, pan: 0.1, length: 0.075, hall: -12 }),
  hit("pip", 297, -33, { take: 2, pitch: 3, pan: 0.35, length: 0.075, hall: -12 }),
  hit("air", 312, -32, { pitch: -3, lead: 0.3 }),
  hit("chime", 312, -25, { pitch: CHIME_E, pan: 0.3, length: 0.22, hall: -12 }),
  hit("chime", 318, -26, { take: 2, pitch: CHIME_A, pan: -0.1, length: 0.33, bend: [[0, -4], [0.07, 0]], hall: -10 }),
  ...run("glint", [315, 321, 323], { level: -30, pan: [0.2, -0.3], hall: -12 }),
  ...run("tick", [328, 331], { level: -27, take: 2, pan: [-0.3, 0] }),
  hit("cloth", 345, -31, { pitch: 7, pan: -0.2 }),
  hit("tile", 348, -25, { pitch: 3, pan: -0.1 }),
  hit("tick", 352, -30, { take: 4 }),
  ...typing(
    -23,
    [358, 365, 371, 375, 381, 383, 392, 396, 402, 406, 411, 420, 425, 432, 434, 438],
    [369, 378, 385, 393, 399, 407, 413, 422, 429, 435, 443],
  ),
  // The button turns blue and the camera falls into it.
  hit("chime", 438, -28, { take: 3, pitch: CHIME_A, length: 0.35, bend: [[0, -9], [0.11, 0]], hall: -14 }),
  hit("boom", 446, -9, { length: 1.3 }),
  ...click(457, 461),
  // A star turns upright.
  hit("bell", 466, -21, { pitch: 1, hall: -8 }),
  ...run("drip", [470, 474], { level: -30, to: -35, take: 2, pitch: [7, 3], pan: [0.2, -0.2], hall: -12 }),
  ...run("glint", [469, 472, 476, 481], { level: -28, to: -38, pan: [-0.4, 0.5], hall: -10 }),
];

const ANSWER: readonly Effect[] = [
  hit("boom", 489, -13, { take: 2, pitch: -7, length: 0.5 }),
  // A spreadsheet icon jumps into the line: a whistle up and down, with splashes.
  hit("chirpUp", 490, -26, { take: 2, pitch: -10, lead: 0.2 }),
  hit("chirp", 496, -26, { take: 2, pitch: -10, length: 0.17 }),
  hit("bubble", 496, -26, { take: 4, pitch: 4, pan: 0.1 }),
  hit("bubble", 501, -26, { take: 6, pitch: 7, pan: -0.1 }),
  ...run("drip", [493, 501, 503], { level: -22, take: 1, pitch: [3, 8], pan: [-0.15, 0.2], hall: -16 }),
  ...run("tick", [514, 517], { level: -33 }),
  ...run("bell", [525, 531], { level: -34, pitch: [-5, -7], pan: [-0.5, -0.3], hall: -10 }),
  // The card and its text arrive in seven taps.
  ...run("tile", [540, 543, 545, 547], { level: -23, to: -25, pitch: [-2, 1], pan: [-0.4, -0.2], hall: -18 }),
  ...run("tile", [553, 555, 560], { level: -28, to: -30, take: 5, pitch: [2, 5], pan: [-0.1, 0.1], hall: -18 }),
  hit("bellTree", 540, -39, { pitch: -2, length: 0.55, pan: -0.2, hall: -10 }),
  hit("glint", 571, -36, { take: 6, pan: -0.4, hall: -10 }),
  ...click(589, 592),
];

const DASHBOARD: readonly Effect[] = [
  ...run("cork", [609, 614, 617], { level: -28, pitch: [-5, 0] }),
  ...run("pebble", [610, 616], { level: -33, take: 5 }),
  // The app fills the screen behind the toast.
  hit("swell", 640, -33, { lead: 0.75, length: 1.3, hall: -12 }),
  hit("surf", 640, -32, { lead: 0.75, length: 1.3, hall: -12 }),
  ...run("glint", [632, 638, 644, 648, 652], { level: -34, to: -29, pitch: [-4, 0], pan: [-0.4, 0.4], hall: -10 }),
  hit("blob", 653, -28, { take: 3, pitch: 5 }),
  hit("chirp", 653, -27, { take: 1, pitch: 2, pan: -0.1, length: 0.22 }),
  hit("chirp", 658, -33, { take: 3, pan: -0.45, hall: -14 }),
  ...click(686, 689),
  // A spreadsheet opens in the browser.
  hit("clink", 692, -32, { take: 4, pitch: 4, length: 0.13, hall: -12 }),
  hit("cloth", 714, -34, { pitch: 5 }),
  ...run("latch", [722, 725, 726, 727], { level: -31, pitch: [3, 6], pan: [0.2, -0.2] }),
];

const PUBLISH: readonly Effect[] = [
  // The rocket tile pops out of the word.
  hit("chime", 752, -29, { take: 3, pitch: CHIME_A, length: 0.14, pan: 0.3, hall: -12 }),
  ...run("glint", [753, 755], { level: -27, pan: [0.2, 0.4], hall: -12 }),
  hit("tick", 777, -34),
  hit("glint", 785, -38, { take: 3 }),
  ...run("pip", [798, 801, 807], { level: -33, pitch: [5, 9], hall: -14 }),
  hit("drip", 830, -26, { take: 1, pitch: 3, hall: -14 }),
  hit("tick", 834, -29),
  ...click(863, 867),
  // The toolbar is sucked away and the rocket is drawn in one stroke.
  hit("air", 884, -23, { pitch: -4, lead: 0.4, length: 0.55 }),
  hit("hiss", 887, -24, { lead: 0.18, length: 0.23 }),
  hit("boom", 884, -16, { take: 2, length: 0.23 }),
  hit("thump", 888, -12, { pitch: -5 }),
  // It lifts off, a colour wipes past, and a coin of light becomes a banknote.
  hit("shimmer", 961, -37, { take: 2, hall: -10 }),
  hit("air", 961, -37, { pitch: 5 }),
  ...run("tick", [954, 958], { level: -42 }),
  ...run("glass", [964, 968, 970, 972], { level: -31, to: -26, pitch: [-3, 4], pan: [-0.2, 0.2], length: 0.09, hall: -12 }),
  hit("harp", 972, -33, { take: 1, pitch: 3, length: 0.7, hall: -12 }),
  ...run("glass", [976, 979, 981, 984], { level: -38, to: -44, pitch: [1, -7], take: 2, pan: [-0.4, 0.4], length: 0.09, hall: -10 }),
  hit("glint", 1008, -36, { take: 7 }),
];

const IDEAS: readonly Effect[] = [
  ...run("bell", [1042, 1047], { level: -43, pitch: [-3, 0], pan: [-0.5, -0.3], hall: -8 }),
  // A line of light turns the corner into the prompt, and the word "Build" comes up.
  hit("drip", 1087, -22, { take: 2, pitch: 7, pan: -0.25, hall: -14 }),
  ...run("glint", [1098, 1099, 1102], { level: -36, pan: [-0.1, 0.1], hall: -12 }),
  ...run("bubble", [1098, 1100], { level: -25, to: -29, take: 2, pitch: [4, 6] }),
  ...run("glint", [1142, 1144, 1146, 1148, 1149, 1151, 1153, 1158, 1160], { level: -31, to: -36, pitch: [-3, 2], pan: [-0.6, 0.6], hall: -12 }),
  ...[1142, 1146, 1149, 1153, 1160].map((frame, i) => hit("glass", frame, -36, { take: 3, pitch: -7, length: 0.06, pan: 0.3 * i - 0.6 })),
  // Three chips; the green one is pressed.
  hit("glass", 1184, -28, { take: 3, pan: -0.3, hall: -12 }),
  ...run("glint", [1187, 1188], { level: -38, pan: [-0.3, -0.1], hall: -12 }),
  ...click(1210, 1214),
  hit("swell", 1241, -33, { take: 2, lead: 0.9, length: 1.25, hall: -10 }),
  hit("cloth", 1241, -28, { pitch: -3 }),
];

const REQUEST: readonly Effect[] = [
  hit("cork", 1262, -30, { take: 3, pitch: -7, length: 0.09 }),
  ...typing(
    -25,
    [1275, 1279, 1297, 1299, 1304, 1308, 1316, 1322, 1328, 1333, 1338, 1341, 1350, 1353, 1356, 1363, 1366, 1371],
    [1285, 1288, 1302, 1319, 1344, 1348, 1360, 1370, 1374, 1377],
  ),
  ...click(1420, 1424),
  hit("air", 1437, -31, { pitch: -5, lead: 0.2, length: 0.28 }),
  hit("boom", 1443, -11, { pitch: -9, length: 0.47 }),
  ...run("pip", [1463, 1523], { level: -33, take: 5, pitch: [9, 9], hall: -14 }),
];

const APP: readonly Effect[] = [
  // The studio slides in around the phone.
  ...run("tile", [1551, 1554], { level: -29, to: -32, take: 2, pitch: [-4, -2] }),
  hit("thump", 1551, -30),
  ...click(1614, 1617),
  // The download arrow, the phone and its progress bar.
  hit("chime", 1633, -29, { take: 2, pitch: -0.6, length: 0.6, bend: [[0, -10], [0.16, 0], [0.28, 0], [0.42, -2]], hall: -14 }),
  hit("chirp", 1699, -32, { take: 3, pitch: -9, pan: -0.3, length: 0.24 }),
  hit("chirpUp", 1706, -35, { take: 2, pitch: -9, lead: 0.14, length: 0.17, hall: -14 }),
  ...run("clink", [1710, 1715, 1723], { level: -30, pitch: [6, 9], pan: [0, 0.5], length: 0.09, hall: -12 }),
  ...run("bubble", [1714, 1720], { level: -23, take: 3, pitch: [6, 9], pan: [0.3, 0.5] }),
  // The camera leans on the icon until it opens.
  hit("air", 1747, -26, { pitch: -1, lead: 0.3, length: 0.4 }),
  hit("hiss", 1752, -36),
  hit("tick", 1752, -29),
  ...run("tick", [1757, 1762, 1772], { level: -45, take: 3, pan: [-0.3, 0.3] }),
  hit("surf", 1780, -28, { lead: 0.4, length: 0.56, pitch: 5, hall: -14 }),
  hit("hiss", 1781, -29, { lead: 0.35 }),
  ...run("glint", [1791, 1793], { level: -42, pan: [0.4, -0.4], hall: -12 }),
];

const FINALE: readonly Effect[] = [
  hit("latch", 1823, -36, { pitch: -5 }),
  hit("pip", 1826, -28, { take: 3, hall: -14 }),
  hit("blob", 1831, -24, { take: 2, pitch: 7, hall: -14 }),
  hit("drip", 1835, -25, { take: 4, pitch: 5, hall: -14 }),
  hit("thump", 1826, -29, { take: 2, pitch: -4 }),
  hit("hiss", 1878, -40),
  hit("swell", 1878, -36, { pitch: -3 }),
  // The mark unrolls into the wordmark, and the address settles under it.
  hit("tick", 1930, -44, { pan: -0.4 }),
  hit("pip", 1979, -24, { take: 6, pitch: 4, length: 0.085 }),
];

export const EFFECTS: readonly Effect[] = [
  ...OPENING, ...ORBIT, ...PROMPT, ...ANSWER, ...DASHBOARD, ...PUBLISH, ...IDEAS, ...REQUEST, ...APP, ...FINALE,
];
