/**
 * "Publishing your app": a dark tile falls into place out of the dark while a rocket draws itself on it. A field of
 * colour blooms behind, night rises over a planet below, and as the rocket takes off a green light sets out along the rim.
 */
import { SCREEN } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import type { TextStyle } from "../engine/type.ts";
import { WHITE } from "../palette.ts";
import { drawWheel } from "../parts/color-wheel.ts";
import { drawNight } from "../parts/horizon.ts";
import { drawTile, tileOutline, type Tile } from "../parts/tile.ts";
import { drawDot, drawThread, type Thread } from "../parts/tracer.ts";
import data from "../tracks/rocket.json" with { type: "json" };
import { drawNews } from "./published/news.ts";
import { drawField } from "./rocket/field.ts";
import { drawRocket, type Span } from "./rocket/icon.ts";
import { GREEN_LIGHT, GREEN_LINE, RIM_THREAD, TILE_EDGE } from "./rocket/light.ts";

const track = new Tracks(data);

/** The faint light the tile brings with it, clockwise from the right. */
const HALO = [
  "#260c04", "#260c07", "#260b09", "#230706", "#180507", "#0a0914", "#041327", "#06172c", "#07111f", "#0d080f", "#190605", "#220902",
];
const HALO_CENTER = { x: 976, y: 546 } as const;

/** The captions take their colour from the light behind them, with this much plain white (`sheen`) on top. */
const CAPTIONS = [
  { name: "domain", text: "Setting up domain", tracking: 0, sheen: 0.06 },
  { name: "publishing", text: "Publishing your app", tracking: 0.0008, sheen: 0.17 },
] as const;
const CAPTION_BASELINE = 554.4;

const ALL_GREEN: Pick<Thread, "change" | "colors"> = {
  change: { from: 0, to: 1 },
  colors: { line: [GREEN_LINE, GREEN_LINE], light: [GREEN_LIGHT, GREEN_LIGHT, GREEN_LIGHT] },
};

/** The rocket has left the tile. */
const ROCKET_GONE = 960;

/** The first of the next line shows. */
const NEWS_IN = 957;

const span = (name: string, frame: number): Span => [track.at(`${name}.from`, frame), track.at(`${name}.to`, frame)];

export function draw(stage: Stage, frame: number): void {
  drawField(stage, frame);
  drawCaptions(stage, frame);
  drawRim(stage, frame);
  drawWheel(stage, HALO, { ...HALO_CENTER, ...track.group("halo", ["radius", "spread", "gain"], frame) });
  const tile = track.group("tile", ["x", "y", "w"], frame);
  drawTile(stage, tile, TILE_EDGE, track.at("edge.strength", frame));
  if (frame < ROCKET_GONE) drawCargo(stage, tile, frame);
  if (frame >= NEWS_IN) drawNews(stage, frame);
  stage.defocus(track.at("blur", frame));
}

/** The two captions only brighten the colours behind them, so they come and go with the field. */
function drawCaptions(stage: Stage, frame: number): void {
  for (const { name, text, tracking, sheen } of CAPTIONS) {
    if (frame < track.start(`${name}.x`)) continue;
    const { x, size, blur, alpha } = track.group(name, ["x", "size", "blur", "alpha"], frame);
    const style: TextStyle = { font: "uiMedium", size, tracking };
    const write = (on: Stage) => on.text(SCREEN, text, x, CAPTION_BASELINE, style, WHITE);
    stage.layer({ mode: "overlay", blur, alpha }, write);
    stage.layer({ blur, alpha: alpha * sheen * Math.min(1, track.at("field.gain", frame)) }, write);
  }
}

/** The planet's rim: first only where night begins, then lit by the tracer that runs along it. */
function drawRim(stage: Stage, frame: number): void {
  const dot = frame < track.start("dot.x") ? undefined : track.group("dot", ["x", "y", "r"], frame);
  if (dot) drawThread(stage, SCREEN, { ...RIM_THREAD, ...ALL_GREEN, head: dot.x });
  drawNight(stage, SCREEN, track.at("night.across", frame), track.at("night.down", frame));
  if (dot) drawDot(stage, SCREEN, dot);
}

/** The rocket shows only inside the tile, which is how it flies out of it. */
function drawCargo(stage: Stage, tile: Tile, frame: number): void {
  stage.clipped(SCREEN, tileOutline(tile), () => drawRocket(stage, {
    ...track.group("rocket", ["x", "y", "size"], frame),
    outline: span("outline", frame),
    left: span("left", frame),
    right: span("right", frame),
    flame: span("flame", frame),
  }));
}
