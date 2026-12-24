/** The mark's halves have become the sides of a box. A wish is typed into it, letter by letter, and sent. */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { WIDTH, HEIGHT, type Stage, type Stops } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawBuildButton, drawCaret, drawHint, drawPanel, drawTool, drawTyped, type Rim } from "../parts/composer.ts";
import { drawRails } from "../parts/rails.ts";
import data from "../tracks/prompt.json" with { type: "json" };

const track = new Tracks(data);

/** Evenly spaced colours that close a circle. */
const wheel = (...colors: string[]): Stops => [...colors, colors[0]].map((color, i) => [i / colors.length, color]);

/** Orange, red, a gap, blue, teal, green, a gap, yellow. */
const RIM: Rim = {
  line: wheel(
    "#f69613", "#ed7723", "#e4642e", "#dd522f", "#ce412f", "#963733", "#40425d", "#3b67a6",
    "#4280d3", "#418ccc", "#3a91b2", "#319793", "#2c9b7d", "#289e6b", "#269f5c", "#259d51",
    "#26964a", "#288c42", "#29803b", "#2d7333", "#376328", "#7b6d16", "#c5910d", "#f1a613",
  ),
  light: wheel(
    "#8b5505", "#8c460b", "#7c340e", "#7b2912", "#791f16", "#2b0c0a", "#020407", "#0d1b2f",
    "#1c3d6d", "#1e4e74", "#1c5468", "#165453", "#135647", "#11583d", "#0f5933", "#0d592a",
    "#0c4d21", "#0c3a18", "#0a2910", "#081809", "#040d04", "#110d01", "#312601", "#825d01",
  ),
};

const WISH = "Create an app that uses Google Sheets to help me track my Copenhagen vacation expenses";
/** The hint is gone and the first letter is there; after that comes one letter a frame. */
const TYPING_FROM = 357;
/** The caret blinks as long as there is something to type, and a little longer. */
const CARET = { from: 355.5, period: 10.45, lit: 5.2, until: 446 };

const TOOLS_IN = { mic: 320, add_circle: 323 } as const;
const RAILS_OUT = { from: 319, to: 327 };

export function draw(stage: Stage, frame: number): void {
  drawRails(stage, frame, railLight(frame));
  const exit = track.group("exit", ["size", "x", "y", "alpha", "blur"], frame);
  const inset = (1 - exit.size) / 2;
  const view = within(SCREEN, WIDTH * inset + exit.x, HEIGHT * inset + exit.y, exit.size);
  stage.layer({ alpha: exit.alpha }, (on) => drawComposer(on, view, frame));
  stage.defocus(exit.blur, { linear: true });
}

const railLight = (frame: number): number =>
  Math.min(1, Math.max(0, (RAILS_OUT.to - frame) / (RAILS_OUT.to - RAILS_OUT.from)));

function drawComposer(stage: Stage, view: Plane, frame: number): void {
  const { x, y, zoom, width } = track.group("box", ["x", "y", "zoom", "width"], frame);
  const plane = within(view, x, y, zoom);
  drawPanel(stage, plane, width, RIM, track.at("rim.turn", frame), track.at("rim.gain", frame));
  drawWish(stage, plane, frame);
  for (const [name, start] of Object.entries(TOOLS_IN) as [keyof typeof TOOLS_IN, number][]) {
    if (frame >= start) drawTool(stage, plane, name, track.at("tool.drop", frame - start));
  }
  drawBuildButton(stage, plane, width, track.group("build", ["blue", "glow", "press", "shade"], frame));
}

function drawWish(stage: Stage, plane: Plane, frame: number): void {
  if (frame < TYPING_FROM) return drawHint(stage, plane);
  const text = WISH.slice(0, frame - TYPING_FROM + 1);
  drawTyped(stage, plane, text);
  if (frame < CARET.until && (frame - CARET.from) % CARET.period < CARET.lit) drawCaret(stage, plane, text);
}
