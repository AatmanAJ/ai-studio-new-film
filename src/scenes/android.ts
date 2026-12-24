/**
 * "Android Apps": the point of light runs under the title, turns up and back round two corners, and leaves the composer
 * standing in its thread. The "Build" button grows inside, and suggestions slide in below.
 */
import { SCREEN, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { circle, curve, polyline, type Path } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { flattened, trimmed } from "../engine/trim.ts";
import { measure, type TextStyle } from "../engine/type.ts";
import { BLACK, WHITE } from "../palette.ts";
import { BUTTON } from "../parts/build-button.ts";
import { drawChips } from "../parts/chips.ts";
import { drawButton } from "../parts/composer.ts";
import { drawFlowLight, straightPaint, type Flow } from "../parts/flow-rim.ts";
import { acrossLine } from "../parts/title.ts";
import { drawDot, type Dot } from "../parts/tracer.ts";
import data from "../tracks/android.json" with { type: "json" };

const track = new Tracks(data);

/** Everything is measured from the composer's lower right corner, in its units. */
const PANEL = { width: 1480, height: 225.3, radius: 31 };
const MIDDLE: Vec2 = [-PANEL.width / 2, -PANEL.height / 2];
/** The thickness of the thread. */
const LINE = 1.25;

/** The thread comes over a low hill from the left before it runs level into the corner. */
const HILL: readonly Vec2[] = [
  [-900, 52], [-700, 24.3], [-620, 13.55], [-560, 6.2], [-500, 2.25], [-440, 0],
  [-380, -1.33], [-300, -2.05], [-220, -1.86], [-140, -1.05], [-70, -0.3], [-PANEL.radius, 0],
];
/** From there it goes round both corners and back to the left. */
const CLIMB = climb(PANEL);
const CLIMB_LENGTH = PANEL.width + PANEL.height + (Math.PI - 3) * PANEL.radius;

function climb({ width, height, radius: r }: typeof PANEL): Path {
  /** How far the handles of a quarter circle stand from its corner. */
  const near = r * 0.4477;
  return [
    ["M", -r, 0], ["C", -near, 0, 0, -near, 0, -r],
    ["L", 0, r - height], ["C", 0, near - height, -near, -height, -r, -height],
    ["L", -width, -height],
  ];
}

/** The colours that travel along the thread. They stand closer together until it turns the corner. */
const FLOW: Flow = {
  line: [
    "#9a3228", "#ac4232", "#be513e", "#a94a3d", "#743733", "#2c181a", "#150d0f", "#060606", "#040706", "#091a10", "#102c1c", "#215633", "#368850",
    "#48b169", "#4bc372", "#47bd6e", "#41a85c", "#478c46", "#6b8b40", "#a59b3b", "#d5bd44", "#d9cc41", "#efe065",
  ],
  light: [
    "#ff1f01", "#ff2e0a", "#fb3513", "#d12e1e", "#792220", "#38131a", "#0f040a", "#010101", "#010303", "#011208", "#023514", "#046523", "#0aa638",
    "#10d84e", "#11e853", "#12e24f", "#1ac83f", "#2aa627", "#609812", "#baaf06", "#ffe203", "#ffff02", "#ffff01", "#ffff00", "#ffc900", "#f43b01",
    "#390000", "#000000",
  ],
  first: -360, step: 60, slant: 1.044,
};

const TITLE = "Android Apps";
const TITLE_STYLE: TextStyle = { font: "sansMedium", size: 54.67 };
const TITLE_PLACE = { x: -506.2, y: -39.2, width: measure(TITLE, TITLE_STYLE) };
/** Light grey, and a little darker towards both ends. */
const TITLE_PAINT: Paint = {
  from: [TITLE_PLACE.x, 0], to: [TITLE_PLACE.x + TITLE_PLACE.width, 0],
  stops: [[0, "#b0b0b0"], [0.055, "#bbbbbb"], [0.155, "#cbcbcb"], [0.3, "#d2d2d2"], [0.85, "#d2d2d2"], [0.96, "#bebebe"], [1, "#b2b2b2"]],
};

/** The suggestions are there after the cut in the camera's run. */
const CHIPS_FROM = 1094;
const CHIPS_TOP = 41.2;
const BUTTON_FROM = 1095;
const BUTTON_PLACE = { x: -121.3, y: -60.4 };
/** The point is so far out on the left that its light no longer shows. */
const POINT_GONE = 1125;
/** The point's own light on the ground, half of it in the colours of the thread. In film pixels. */
const POINT_LIGHT = { spread: 200, width: 0, gain: 0.7 };
const POINT_GREEN = "#00ca50";

export function draw(stage: Stage, frame: number): void {
  const { x, y, zoom } = track.group("corner", ["x", "y", "zoom"], frame);
  const corner = within(SCREEN, x, y, zoom);
  drawThread(stage, corner, zoom, frame);
  if (frame < POINT_GONE) drawDot(stage, SCREEN, pointAt(frame));
  drawFadingTitle(stage, corner, frame);
  if (frame >= CHIPS_FROM) drawChips(stage, within(corner, track.at("chips.x", frame), CHIPS_TOP));
  if (frame >= BUTTON_FROM) drawButton(stage, within(corner, BUTTON_PLACE.x, BUTTON_PLACE.y, track.at("build.size", frame)), { layout: BUTTON });
  stage.defocus(track.at("blur", frame));
}

const pointAt = (frame: number): Dot => track.group("point", ["x", "y", "r"], frame);

/** The thread up to the point, its light, and the dark panel that hides one side of it. */
function drawThread(stage: Stage, corner: Plane, zoom: number, frame: number): void {
  const { tail, crest } = track.group("hill", ["tail", "crest"], frame);
  const ground = curve(HILL.map(([x, y]) => [x, y * (y > 0 ? tail : crest)]));
  const thread = reached(ground, track.at("thread.end", frame));
  const { shift, stretch } = track.group("flow", ["shift", "stretch"], frame);
  const flow: Flow = { ...FLOW, first: FLOW.first * stretch, step: FLOW.step * stretch };
  drawFlowLight(stage, corner, flow, MIDDLE, shift, 1, (on, width) => on.stroke(corner, thread, width / zoom, WHITE));
  if (frame < POINT_GONE) {
    const point = pointAt(frame);
    const disc = circle(point.x, point.y, point.r);
    drawFlowLight(stage, corner, flow, MIDDLE, shift, 1, (on) => on.fill(SCREEN, disc, WHITE), [POINT_LIGHT]);
    stage.glow(POINT_LIGHT, (on) => on.fill(SCREEN, disc, POINT_GREEN));
  }
  stage.fill(corner, [...ground, ...CLIMB.slice(1), ["Z"]], BLACK);
  stage.stroke(corner, thread, LINE, straightPaint(flow, flow.line, MIDDLE, shift));
}

/** What there is of the thread when it ends this far behind the hill. The point covers its ragged end. */
function reached(ground: Path, end: number): Path {
  const level = flattened(ground).filter(([x]) => x <= end - PANEL.radius);
  return polyline([...level, ...flattened(trimmed(CLIMB, 0, end / CLIMB_LENGTH))]);
}

/** The title appears from the left as the point passes, and goes from the left when it turns the corner. */
function drawFadingTitle(stage: Stage, corner: Plane, frame: number): void {
  const { x, y, width } = TITLE_PLACE;
  const edge = (name: "in" | "out"): { from: Vec2; to: Vec2 } => acrossLine(x, y, width, track.group(name, ["from", "span"], frame));
  stage.masked(corner, { ...edge("in"), stops: fade(WHITE, 1, 0) }, (shown) =>
    shown.masked(corner, { ...edge("out"), stops: fade(WHITE, 0, 1) }, (left) =>
      left.text(corner, TITLE, x, y, TITLE_STYLE, TITLE_PAINT, track.at("title.alpha", frame))));
}
