/**
 * The miniature city as the weather app shows it. It is modelled and photographed once, and is a picture from then on,
 * until the camera moves.
 */
import { multiply, within, type Plane } from "../../engine/geometry.ts";
import { rect } from "../../engine/path.ts";
import type { Paint, Stage } from "../../engine/stage.ts";
import { lastingSurface } from "../../engine/surface.ts";
import { sample, type Keys } from "../../engine/track.ts";
import type { TextStyle } from "../../engine/type.ts";
import { SCREEN_PLACE } from "./arena.ts";
import { ACROSS, seen } from "./camera.ts";
import { drawClouds, drawRain, photographCloud } from "./clouds.ts";
import { HANGAR_FRONT } from "./hangar.ts";
import { buildCity } from "./model.ts";
import { photograph, type Picture } from "./render.ts";
import { WORLD, type Frame, type Solid } from "./solid.ts";

/** The part of the app's screen that the city takes up, in units: a 200th of the screen's width. */
const VIEW = { left: 0, top: 266, width: ACROSS, height: 82 };
/** Pixels per unit at film size: as many as the largest screen in the film has. */
const DENSITY = 3.06;

/** Late in the film the camera swings slowly round the theatre, and what lies behind it moves to the right. */
const SWING: Keys = [[42, 0], [47, 0.0096], [51.5, 0.0226], [55.5, 0.029], [61.5, 0.042], [67.5, 0.0514], [72.5, 0.0577], [80, 0.066]];
/** Until this time the clouds' own keys tell where they are. */
const CLOUDS_FROM = 52;

/** The whole miniature is a touch soft, as if seen through a lens, in film pixels. The app around it is not. */
const SOFTNESS = 0.38;

/** The last photograph of each size: the city while the camera stands at `swing`. */
const cities = new Map<number, { readonly swing: number; readonly picture: CanvasImageSource }>();
const clouds = new Map<number, CanvasImageSource>();
let model: Solid | undefined;

function cityPicture(size: number, swing: number): CanvasImageSource {
  const known = cities.get(size);
  if (known?.swing === swing) return known.picture;
  model ??= buildCity();
  const picture = developed(photograph(model, { ...VIEW, density: DENSITY * size, swing }));
  cities.set(size, { swing, picture });
  return picture;
}

function cloudPicture(size: number): CanvasImageSource {
  const picture = clouds.get(size) ?? developed(photographCloud(DENSITY * size));
  clouds.set(size, picture);
  return picture;
}

function developed({ width, height, data }: Picture): CanvasImageSource {
  const sheet = lastingSurface(width, height);
  const image = sheet.createImageData(width, height);
  image.data.set(data);
  sheet.putImageData(image, 0, 0);
  return sheet.canvas;
}

/** `width` is that of the screen on its plane, `time` counts frames since the app started. */
export function drawCity(stage: Stage, plane: Plane, width: number, time: number): void {
  const units = within(plane, 0, 0, width / ACROSS);
  const size = Math.max(1, Math.ceil(stage.scale));
  const swing = sample(SWING, time);
  const more = Math.max(0, swing - sample(SWING, CLOUDS_FROM));
  stage.layer({ blur: SOFTNESS }, (on) => {
    on.image(units, cityPicture(size, swing), VIEW.left, VIEW.top, VIEW.width, VIEW.height);
    drawShow(on, units, swing);
    drawLettering(on, units, swing);
    drawClouds(on, units, cloudPicture(size), time, more);
    drawRain(on, units, time, more);
  });
}

/** A wall of the city to paint on: along it, and down from the height where it begins. */
function wall(units: Plane, swing: number, frame: Frame, along: number, out: number, height: number): Plane {
  const corner = seen(frame(along, out, height), swing);
  const [ahead, below] = [seen(frame(along + 1, out, height), swing), seen(frame(along, out, height - 1), swing)];
  return multiply(units, [
    ahead[0] - corner[0], below[0] - corner[0], corner[0], ahead[1] - corner[1], below[1] - corner[1], corner[1], 0, 0, 1,
  ]);
}

/** The show on the screen of the theatre: a bright cloud of stars in deep blue. */
const { width: SHOW_WIDTH, height: SHOW_HEIGHT } = SCREEN_PLACE;
const SHOW: readonly Paint[] = [
  { from: [0, 0], to: [SHOW_WIDTH, 0], stops: [[0, "#2a55d2"], [0.5, "#3f78e2"], [1, "#4a80e4"]] },
  { center: [SHOW_WIDTH * 0.75, SHOW_HEIGHT * 0.25], radius: SHOW_WIDTH * 0.34, stops: [[0, "#a9d2fb"], [1, "#6ea3f000"]] },
  { center: [SHOW_WIDTH * 0.92, SHOW_HEIGHT * 0.9], radius: SHOW_WIDTH * 0.3, stops: [[0, "#2149c4"], [1, "#2149c400"]] },
  { center: [SHOW_WIDTH * 0.1, SHOW_HEIGHT * 0.65], radius: SHOW_WIDTH * 0.28, stops: [[0, "#1f45c2"], [1, "#1f45c200"]] },
  { center: [SHOW_WIDTH * 0.53, SHOW_HEIGHT * 0.6], radius: SHOW_WIDTH * 0.3, stops: [[0, "#e6f4ff"], [0.4, "#c4e0fecc"], [1, "#7fb0f200"]] },
];

function drawShow(stage: Stage, units: Plane, swing: number): void {
  const { x, z, top } = SCREEN_PLACE;
  const plane = wall(units, swing, WORLD, x, z, top);
  for (const paint of SHOW) stage.fill(plane, rect(0, 0, SHOW_WIDTH, SHOW_HEIGHT), paint);
}

/** The name on the hall, in units along its front. */
const NAME = { text: "MOUNTAIN VIEW", along: 20.4, height: 13.6, color: "#3b4a66" };
const LETTERS: TextStyle = { font: "uiBold", size: 2.8, tracking: 0.125 };

const drawLettering = (stage: Stage, units: Plane, swing: number): void =>
  stage.text(wall(units, swing, HANGAR_FRONT, NAME.along, 0, NAME.height), NAME.text, 0, 0, LETTERS, NAME.color, 0.92);
