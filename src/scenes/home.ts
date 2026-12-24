/** The app comes home: a beam brings the phone, the new icon pops up and is pressed, and the weather opens over the screen. */
import { rotated, SCREEN, within, type Plane } from "../engine/geometry.ts";
import { roundedRect } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawHomeScreen, NEWCOMER_AT } from "../parts/home-screen.ts";
import { drawPhone, drawScreenTop, SCREEN_OUTLINE } from "../parts/phone.ts";
import { APP, APP_CORNER, drawWeatherApp } from "../parts/weather-app.ts";
import data from "../tracks/home.json" with { type: "json" };
import { drawBeam, drawRipple } from "./home/beam.ts";
import { drawEchoes } from "./home/echoes.ts";

const track = new Tracks(data);

/** The first shot starts here. */
const START = 1694;
/** The tip of the beam is behind the phone. */
const ARRIVED = 1699;
/** The close shot of the icon, and the wide one in which the app opens. */
const CLOSE = 1741;
const OPEN = 1771;

/** Degrees that the hands of the clock turn in a frame, and where they stand at the start. */
const MINUTE = { start: 77.35, speed: 0.3351 };
const HOUR = { start: -39.45, speed: 0.3225 };

/** What the app shows. Its own clock runs from this frame, so that its clouds and rain are under way when it opens. */
const APP_START = 1744.5;
const DEGREES = 75;

export function draw(stage: Stage, frame: number): void {
  if (frame < CLOSE) drawBeam(stage, track.group("beam", ["tail", "tip", "start", "length"], frame), frame >= ARRIVED);
  if (frame >= OPEN) drawEchoes(stage, (delay) => track.at("echo.tilt", frame - delay), track.at("drop", frame));

  const phone = phoneAt(frame);
  drawPhone(stage, phone);
  drawHomeScreen(stage, phone, {
    minute: MINUTE.start + MINUTE.speed * (frame - START),
    hour: HOUR.start + HOUR.speed * (frame - START),
    newcomer: track.group("newcomer", ["scale", "pressed"], frame),
  });
  if (frame < CLOSE) {
    const { inner, outer, alpha } = track.group("ripple", ["inner", "outer", "alpha"], frame);
    stage.clipped(phone, SCREEN_OUTLINE, () => drawRipple(stage, phone, NEWCOMER_AT, inner, outer, alpha));
  }
  if (frame >= OPEN) drawOpening(stage, phone, frame);
  drawScreenTop(stage, phone);
}

function phoneAt(frame: number): Plane {
  const { x, y, scale, roll } = track.group("phone", ["x", "y", "scale", "roll"], frame);
  return rotated(within(SCREEN, x, y + track.at("drop", frame), scale), (roll * Math.PI) / 180);
}

/** The app grows out of its icon and turns solid on the way. */
function drawOpening(stage: Stage, phone: Plane, frame: number): void {
  const { x, y, scale, alpha } = track.group("app", ["x", "y", "scale", "alpha"], frame);
  const app = within(phone, x, y, scale);
  stage.clipped(phone, SCREEN_OUTLINE, () =>
    stage.layer({ alpha }, (on) =>
      on.clipped(app, roundedRect(0, 0, APP.width, APP.height, APP_CORNER), () =>
        drawWeatherApp(on, app, { degrees: DEGREES, time: frame - APP_START }))));
}
