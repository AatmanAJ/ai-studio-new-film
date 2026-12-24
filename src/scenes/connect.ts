/**
 * "Connect" rushes in while a ring of blue beads turns past it and leaves; then "your favorite Google apps" slides
 * together inside a ring of eight app icons, which spins up and falls into the centre of the frame.
 */
import { multiply, rotated, SCREEN, within, type Plane, type Vec3 } from "../engine/geometry.ts";
import { circle } from "../engine/path.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { BLACK, WHITE } from "../palette.ts";
import { drive, drawAppIcon, forms, gmail, ICON_UNITS, keep, meet, sheets, slides, tasks, type AppIcon } from "../parts/app-icons.ts";
import data from "../tracks/connect.json" with { type: "json" };

const track = new Tracks(data);
const CENTER = [WIDTH / 2, HEIGHT / 2] as const;
/** The camera both rings are seen through: its focal length in film pixels. */
const FOCAL = 1555;

/** One frame shows two moments at once, half of each. */
const DOUBLE = { frame: 157, moments: [156.87, 157.13] } as const;

export function draw(stage: Stage, frame: number): void {
  if (frame !== DOUBLE.frame) return drawMoment(stage, frame);
  for (const moment of DOUBLE.moments) {
    stage.layer({ alpha: 1 / DOUBLE.moments.length, mode: "lighter" }, (on) => drawMoment(on, moment));
  }
}

function drawMoment(stage: Stage, time: number): void {
  for (const bead of BEADS.behind) drawBead(stage, bead, time);
  if (time < CONNECT_GONE) drawConnect(stage, time);
  for (const bead of BEADS.before) drawBead(stage, bead, time);
  if (time >= RING_IN) drawRing(stage, time);
}

// The beads

/** From back to front: which beads pass behind the word and which before it. */
const BEADS = { behind: [0, 3, 1, 2, 8, 9, 10, 11, 12], before: [4, 5, 6, 7] };
const BEADS_GONE = 161;
/** Their light comes from the lower right: black at `from`, full at `to`, in film pixels. */
const BEAD_LIGHT = { from: [0, 207.5], to: [28.1, 500.4], stops: [[0, BLACK], [1, "#3074e6"]] } as const;

/** A flat blue ball in its own light, which tints whatever is behind it. */
function drawBead(stage: Stage, index: number, time: number): void {
  const name = `bead${index}`;
  if (time < track.start(`${name}.x`) || time >= BEADS_GONE) return;
  const { x, y, r, light } = track.group(name, ["x", "y", "r", "light"], time);
  if (light <= 0) return;
  const paint = (on: Stage): void => on.layer({ alpha: light }, (sheet) =>
    sheet.clipped(stretched(x, y), circle(0, 0, r), () => sheet.fill(SCREEN, circle(x, y, 2 * r), BEAD_LIGHT)));
  stage.glow({ spread: 0.73 * r + 1.7, gain: 0.84 * light ** 0.4, covers: true }, paint);
  paint(stage);
}

/** A ball off to the side looks stretched away from the centre of a wide lens. */
function stretched(x: number, y: number): Plane {
  const [dx, dy] = [x - CENTER[0], y - CENTER[1]];
  return within(rotated(within(SCREEN, x, y), Math.atan2(dy, dx)), 0, 0, Math.hypot(1, Math.hypot(dx, dy) / FOCAL), 1);
}

// "Connect"

const CONNECT_GONE = 156;
const CONNECT = { font: "sansMedium", tracking: -0.0241 } as const;
/** Three sizes of glow around the word, in film pixels; the tracks hold how bright each one is. */
const HALO = { near: 10, mid: 40, far: 130 } as const;

function drawConnect(stage: Stage, time: number): void {
  if (time < track.start("connect.x")) return;
  const { x, y, size, red, green, blue } = track.group("connect", ["x", "y", "size", "red", "green", "blue"], time);
  const word = (on: Stage, color: string): void => on.text(SCREEN, "Connect", x, y, { ...CONNECT, size }, color);
  // The light is bluer than the letters are.
  const hue = [red, green, blue].map((v) => 255 * (v / blue) ** 2);
  for (const reach of ["near", "mid", "far"] as const) {
    const gain = track.at(`connect.${reach}`, time);
    stage.glow({ spread: HALO[reach], gain, covers: true }, (on) => word(on, rgb(hue)));
  }
  word(stage, rgb([red, green, blue]));
}

const rgb = (channels: readonly number[]): string => `rgb(${channels.map(Math.round).join(", ")})`;

// The apps, with the words in the middle of their ring

const RING_IN = 155;
const WORDS_GONE = 241;
/** Each app, its size next to the others, and how far its light spreads and how strong it is, in icon units. */
const APPS: ReadonlyArray<readonly [name: string, icon: AppIcon, size: number, glow?: IconGlow]> = [
  ["sheets", sheets, 0.884, { spread: 155, gain: 1.7 }], ["keep", keep, 0.951], ["tasks", tasks, 1.05], ["meet", meet, 0.956],
  ["gmail", gmail, 1.052], ["drive", drive, 1.043], ["slides", slides, 1.06], ["forms", forms, 1.036],
];
const GLOW: IconGlow = { spread: 122, gain: 1.75 };

interface IconGlow {
  readonly spread: number;
  readonly gain: number;
}

interface Hanging {
  readonly depth: number;
  readonly draw: () => void;
}

/** Far things first. */
function drawRing(stage: Stage, time: number): void {
  const icons = APPS.map(([name, icon, size, glow = GLOW]): Hanging => {
    const { x, y, scale } = track.group(name, ["x", "y", "scale"], time);
    const hang = (): void => hangIcon(stage, icon, [x, y, scale], glow, lightOf(name, time));
    return { depth: (FOCAL * size) / scale, draw: () => time >= track.start(`${name}.x`) && hang() };
  });
  const middle = icons.reduce((sum, { depth }) => sum + depth, 0) / icons.length;
  const words: Hanging = { depth: middle, draw: () => time < WORDS_GONE && drawWords(stage, time) };
  for (const { draw } of [...icons, words].sort((a, b) => b.depth - a.depth)) draw();
}

/** The first three fade in as they grow; the others come from outside the frame. */
const lightOf = (name: string, time: number): number => (`${name}.light` in data ? track.at(`${name}.light`, time) : 1);

function hangIcon(stage: Stage, icon: AppIcon, [x, y, scale]: Vec3, { spread, gain }: IconGlow, light: number): void {
  const plane = facing([(x - CENTER[0]) / scale, (y - CENTER[1]) / scale, FOCAL / scale]);
  const paint = (on: Stage): void => drawAppIcon(on, plane, icon, 0, 0, ICON_UNITS, true);
  stage.glow({ spread: spread * scale, gain: gain * light, covers: true }, paint);
  stage.layer({ alpha: light }, paint);
}

/** A plane at a point in front of the camera, turned to look straight at it. */
function facing([x, y, z]: Vec3): Plane {
  const far = Math.hypot(x, y, z);
  const flat = Math.hypot(x, z);
  const lens: Plane = [FOCAL, 0, CENTER[0], 0, FOCAL, CENTER[1], 0, 0, 1];
  const right: Vec3 = [z / flat, 0, -x / flat];
  const down: Vec3 = [(-y * x) / (far * flat), flat / far, (-y * z) / (far * flat)];
  return multiply(lens, [right[0], down[0], x, right[1], down[1], y, right[2], down[2], z]);
}

const WORDS = ["your", "favorite", "Google", "apps"] as const;
const WORDS_STYLE = { font: "sansMedium", tracking: -0.029 } as const;
const WORDS_COLOR = "#f8f8f8";
/** Two sizes of glow around the words, in film pixels at their full size. */
const WORDS_GLOW = [{ spread: 30, gain: 0.08 }, { spread: 90, gain: 0.27 }] as const;

/** The words come together one after the other, hold, and shrink towards the centre. */
function drawWords(stage: Stage, time: number): void {
  const { zoom, shift } = track.group("words", ["zoom", "shift"], time);
  const plane = within(within(SCREEN, CENTER[0] + shift, CENTER[1], zoom), -CENTER[0], -CENTER[1]);
  const { size, y } = track.group("words", ["size", "y"], time);
  const line = (on: Stage, color: string): void => {
    for (const word of WORDS) {
      if (time < track.start(`${word}.x`)) continue;
      on.text(plane, word, track.at(`${word}.x`, time), y, { ...WORDS_STYLE, size }, color, track.at(`${word}.light`, time));
    }
  };
  for (const { spread, gain } of WORDS_GLOW) stage.glow({ spread: spread * zoom, gain }, (on) => line(on, WHITE));
  line(stage, WORDS_COLOR);
}
