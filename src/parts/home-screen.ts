/** The phone's home screen: a clock, a row of apps, and the new one that the film has just built. */
import { mixColor } from "../engine/color.ts";
import { within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { circle, line, polygon, rect, type Path } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import type { TextStyle } from "../engine/type.ts";
import { WHITE } from "../palette.ts";
import { calendar, drawAppIcon, drive, gmail, meet, type AppIcon } from "./app-icons.ts";

export interface HomeState {
  /** The hands of the clock, in degrees clockwise from twelve. */
  readonly minute: number;
  readonly hour: number;
  readonly newcomer: {
    readonly scale: number;
    /** How white a finger has pressed it, 0 to 1. */
    readonly pressed: number;
  };
}

/** Everything is in units of a screen 412 wide. */
const LABEL: TextStyle = { font: "ui", size: 14.78, align: "center" };
const LABEL_COLOR = "#cdcdcd";

const ROW = { icon: 395, label: 448.2, disc: 28.24 };
interface App {
  readonly name: string;
  readonly icon: AppIcon;
  readonly x: number;
  readonly size: number;
  /** How far the icon stands from the middle of its disc. */
  readonly nudge: Vec2;
}
const APPS: readonly App[] = [
  { name: "Drive", icon: drive, x: 64.95, size: 31.7, nudge: [0.56, -1.45] },
  { name: "Gmail", icon: gmail, x: 159.55, size: 29.4, nudge: [-0.1, 0] },
  { name: "Meet", icon: meet, x: 254.05, size: 27.4, nudge: [0.8, -0.8] },
  { name: "Calendar", icon: calendar, x: 348.65, size: 29.1, nudge: [0.45, -0.2] },
];

const NEWCOMER = { x: 76.85, y: 231.55, name: 76.85, disc: 28.6, color: "#fdc500" };
const NEWCOMER_NAME = [{ text: "Miniature", y: 282.9 }, { text: "Weather", y: 300.63 }];
/** Three balls on a flat foot, from the middle of the icon. */
const CLOUD: Path = [...circle(0, -2.8, 8.6), ...circle(-7.25, 3.5, 7.75), ...circle(7.5, 3.8, 7.45), ...rect(-7.25, 2, 14.75, 9.25)];
/** It pops up and is pressed about this point, between the icon and its name. */
const NEWCOMER_PIVOT: Vec2 = [NEWCOMER.x, 252.1];

const CLOCK = { x: 281.75, y: 231, color: "#34a752" };
/** The clock's rim swings round twelve lobes: its middle radius, then how far each overtone of twelve moves it. */
const RIM = { radius: 92.2, waves: [2.166, 0.04, -0.131], tall: 1.012 };
const HANDS = { width: 18.2, minute: { length: 52.8, color: WHITE }, hour: { length: 38.9, color: "#a0c0c0" } };
const HUB = { radius: 9.2, color: "#3a4a40" };

const SCALLOP = polygon(Array.from({ length: 480 }, (_, i): Vec2 => {
  const angle = (2 * Math.PI * i) / 480;
  const r = RIM.waves.reduce((sum, wave, k) => sum + wave * Math.cos(12 * (k + 1) * angle), RIM.radius);
  return [r * Math.cos(angle), r * RIM.tall * Math.sin(angle)];
}));

export function drawHomeScreen(stage: Stage, plane: Plane, { minute, hour, newcomer }: HomeState): void {
  drawClock(stage, within(plane, CLOCK.x, CLOCK.y), minute, hour);
  for (const { name, icon, x, size, nudge } of APPS) {
    stage.fill(plane, circle(x, ROW.icon, ROW.disc), WHITE);
    drawAppIcon(stage, plane, icon, x + nudge[0], ROW.icon + nudge[1], size);
    stage.text(plane, name, x, ROW.label, LABEL, LABEL_COLOR);
  }
  if (newcomer.scale > 0) drawNewcomer(stage, plane, newcomer);
}

function drawClock(stage: Stage, plane: Plane, minute: number, hour: number): void {
  const hand = (degrees: number, { length, color }: typeof HANDS.minute): void => {
    const angle = (degrees * Math.PI) / 180;
    stage.stroke(plane, line([0, 0], [length * Math.sin(angle), -length * Math.cos(angle)]), HANDS.width, color, 1, "round");
  };
  stage.fill(plane, SCALLOP, CLOCK.color);
  hand(hour, HANDS.hour);
  hand(minute, HANDS.minute);
  stage.fill(plane, circle(0, 0, HUB.radius), HUB.color);
}

function drawNewcomer(stage: Stage, plane: Plane, { scale, pressed }: HomeState["newcomer"]): void {
  const [x, y] = NEWCOMER_PIVOT;
  const own = within(within(plane, x, y, scale), -x, -y);
  stage.fill(own, circle(NEWCOMER.x, NEWCOMER.y, NEWCOMER.disc), mixColor(NEWCOMER.color, WHITE, pressed));
  stage.fill(within(own, NEWCOMER.x, NEWCOMER.y), CLOUD, WHITE);
  for (const { text, y: baseline } of NEWCOMER_NAME) {
    stage.text(own, text, NEWCOMER.name, baseline, LABEL, mixColor(LABEL_COLOR, WHITE, pressed));
  }
}

/** Where the new app's icon stands, for the light that spreads from it. */
export const NEWCOMER_AT: Vec2 = [NEWCOMER.x, NEWCOMER.y];
