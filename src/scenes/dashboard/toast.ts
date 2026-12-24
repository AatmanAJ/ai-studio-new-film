/** The dark toast "Google Sheets has been connected", with a rainbow that runs round its outline. */
import { SCREEN, within } from "../../engine/geometry.ts";
import { roundedRect } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import { WHITE } from "../../palette.ts";
import { drawAppIcon, sheets } from "../../parts/app-icons.ts";
import { drawRainbowRim, type Rim } from "../../parts/rainbow-rim.ts";

const LEFT = 286.45;
const WIDTH = 1346.8;
const HEIGHT = 406.2;

/** Its outline is lit in two stretches: yellow to red, then blue to green. */
const RIM: Rim = {
  width: WIDTH,
  height: HEIGHT,
  radius: 40,
  line: 3.6,
  colors: [
    [0, "#050503"], [0.044, "#211a06"], [0.089, "#7f5d0e"], [0.133, "#cc9119"], [0.178, "#ea9320"], [0.244, "#eb7228"],
    [0.311, "#da4d2d"], [0.356, "#b53329"], [0.4, "#531716"], [0.444, "#030203"], [0.489, "#111933"], [0.533, "#3a6abb"],
    [0.556, "#3e7fc8"], [0.6, "#398dad"], [0.667, "#329585"], [0.756, "#2c9c65"], [0.822, "#24954f"], [0.867, "#1f7738"],
    [0.911, "#1c4d25"], [0.956, "#122211"], [1, "#050503"],
  ],
};

const BUTTON = roundedRect(209.4, 238.2, 413.2, 113, 35);

/** `y` is the top of the toast; `turn` is how far the rainbow has run, in degrees. */
export function drawToast(stage: Stage, y: number, turn: number): void {
  if (y < -HEIGHT) return;
  const toast = within(SCREEN, LEFT, y);
  const drawRim = (on: Stage): void => drawRainbowRim(on, toast, RIM, turn);
  stage.glow({ spread: 13, gain: 0.75 }, drawRim);
  drawRim(stage);

  drawAppIcon(stage, toast, sheets, 106.6, 106.4, 73.6);
  stage.text(toast, "Google Sheets has been connected", 208.6, 111.4, { font: "uiMedium", size: 51.03 }, WHITE);
  stage.text(toast, "Open integration panel to review settings and more", 208.6, 193.85, { font: "ui", size: 44.65 }, "#999999");
  stage.fill(toast, BUTTON, "#323232");
  stage.stroke(toast, BUTTON, 3, "#3e3e3e");
  stage.text(toast, "Review settings", 247.2, 310.35, { font: "uiMedium", size: 44.65 }, WHITE);
}
