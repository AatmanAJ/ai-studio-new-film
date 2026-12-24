/** The button this shot is about. It gives way under the pointer and turns white. */
import { within, type Plane } from "../../engine/geometry.ts";
import type { Stage } from "../../engine/stage.ts";
import { BLACK, WHITE } from "../../palette.ts";
import { drawSymbol } from "../../parts/symbols.ts";
import { drawBox } from "./window.ts";

/** The point it shrinks towards, a little above its middle, in units of the window. Everything else is measured from there. */
const PIVOT = { x: -56.7, y: 85.66 } as const;
const LABEL = { text: "Install", size: 14, font: "uiMedium" } as const;

/** As one of the toolbar's buttons, and seen from close up, where it is a touch smaller and its label white. */
const PLAIN = {
  box: { x: -43.1, y: -15.4, w: 86.6, h: 32.8, r: 12, edge: "#3c3c3c" },
  icon: { x: -22.7, y: 0.15, size: 18.6 },
  label: { x: -8.4, y: 5.55 },
  ink: "#d1d1d1",
} as const;
const CLOSE_UP = {
  box: { x: -42.76, y: -14.55, w: 85.64, h: 31.86, r: 12, edge: "#3c3c3c" },
  icon: { x: -23.25, y: 0.5, size: 18.6 },
  label: { x: -9.82, y: 6.41 },
  ink: WHITE,
} as const;
const PRESSED = {
  ...CLOSE_UP,
  box: { ...CLOSE_UP.box, fill: "#dfdfdf", edge: "#c0c0c0" },
  ink: BLACK,
} as const;
const STATES = { plain: PLAIN, closeUp: CLOSE_UP, pressed: PRESSED } as const;

/** `scale` is 1 at rest and smaller while it is held down. */
export function drawInstall(stage: Stage, plane: Plane, state: keyof typeof STATES, scale: number): void {
  const { box, icon, label, ink } = STATES[state];
  const own = within(plane, PIVOT.x, PIVOT.y, scale);
  drawBox(stage, own, box);
  drawSymbol(stage, own, "mobile_arrow_down:20px", icon.x, icon.y, icon.size, ink);
  stage.text(own, LABEL.text, label.x, label.y, LABEL, ink);
}
