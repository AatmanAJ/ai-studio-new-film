/** The composer with a headline above it and suggestions below, then the Android one up close, where it is chosen. */
import { rotated, SCREEN, within, type Plane } from "../engine/geometry.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { BUTTON } from "../parts/build-button.ts";
import { drawChips } from "../parts/chips.ts";
import { drawButton, drawHint, drawTool, type Tools } from "../parts/composer.ts";
import { drawFlowPanel, type Flow, type FlowPanel } from "../parts/flow-rim.ts";
import { drawPointer } from "../parts/pointer.ts";
import { SPARKLE } from "../parts/sparkle.ts";
import data from "../tracks/ideas.json" with { type: "json" };
import { drawHeadline } from "./ideas/headline.ts";

const track = new Tracks(data);

/** The camera jumps in on the first suggestion here. */
const CLOSE_FROM = 1181;

/** Everything stands on the panel; lengths count from the middle of its rim at the top left. */
const TOOLS: Tools = {
  size: 71.75, radius: 27, line: 2.35, icon: 0, top: 166, left: { mic: 47.35, add_circle: 137.2 },
  icons: { mic: { symbol: "mic:20px", size: 46.9, drop: 1.2 }, add_circle: { symbol: "add_circle:20px", size: 38, drop: 0 } },
};
const HINT = { x: -1.8, y: -11.58, alpha: 0.95 };
const CHIPS = { x: -3.4, y: 334.3 };

const WIDE_PANEL: FlowPanel = { width: 1480, height: 276, radius: 34, line: 3.2, slit: 3.4 };
/** Rings of red, green and yellow that come out of the left end of the panel. */
const WIDE_FLOW: Flow = {
  line: [
    "#1c0505", "#511609", "#9a2a12", "#cc4422", "#d34e2c", "#d65039", "#ad4236", "#71312f", "#3d2023", "#1a1114", "#0a0a0b", "#080b0b",
    "#091710", "#12301f", "#1c5734", "#288349", "#33ac5e", "#3bc26a", "#3bc56a", "#3aba61", "#41a44e", "#58923d", "#88952d", "#c8b229",
    "#efd527", "#f5e827", "#fff02c",
  ],
  light: [
    "#180506", "#3c0903", "#891505", "#cf2f0b", "#d83b13", "#d2361d", "#a82b22", "#601d23", "#2b0f18", "#0c060b", "#040406", "#020506",
    "#020c0a", "#032313", "#054822", "#0a7e2c", "#0eaf3f", "#0fc444", "#0fc040", "#14ae36", "#1e9327", "#3b7f17", "#7c860b", "#c1a204",
    "#f6cb03", "#f4e703", "#f7f002", "#ffe102", "#ffa800", "#a64e00", "#3a0a00",
  ],
  first: -120, step: 60, slant: 1.425, source: { at: [-383.4, 32], squeeze: 0.201 },
};
/** Units per frame, and the frame on which the row stands where the colours were read. */
const WIDE_PACE = { speed: 7.396, from: 1158 };

const BUTTON_PLACE = { x: 1331.45, y: 201.9 };

/** The outline of a star at the end of the headline: blue on the left, almost gone on the right. */
const STAR = { x: 1335.35, y: -134.8, line: 2.12 };
const STAR_PAINT: Paint = { from: [-1.05, 0], to: [1.05, 0], stops: [[0, "#5f7ff0"], [0.5, "#3a4a80"], [1, "#0c1012"]] };

const CLOSE = { x: 412.96, zoom: 3.1205 };
const CLOSE_PANEL: FlowPanel = { width: 1474.3, height: 273.1, radius: 36.4, line: 1.95, outer: 39.7 };
/** The panel's rim, from the first chip's top left corner. */
const CLOSE_PANEL_PLACE = { x: 6.26, y: -332.87 };
const CLOSE_TOOLS: Tools = { ...TOOLS, top: -168.25, left: { mic: 50.75, add_circle: 140.55 } };
const CLOSE_FLOW: Flow = {
  line: [
    "#6c1806", "#a72a10", "#e23c19", "#eb492f", "#c14236", "#6b2e31", "#28171c", "#0b0b0e", "#081310", "#0e321e", "#1a6e3b", "#26b75c",
    "#2ee36f", "#2be56f", "#30c658", "#53a23d", "#a2a723", "#ffd817", "#ffff10", "#ffff0f", "#fff608", "#d29e08",
  ],
  light: [
    "#6c0600", "#d81500", "#ff360a", "#ff441b", "#ea3c27", "#72262a", "#1f0a16", "#07090b", "#030b0e", "#042b19", "#0b7432", "#15d554",
    "#1bff6c", "#1bff67", "#28e251", "#4cb62c", "#bcbd15", "#fffd0e", "#ffff0a", "#ffff09", "#ffff0a", "#f0b20a",
  ],
  first: -860, step: 30, slant: -0.004,
};
const CLOSE_PACE = { speed: 2.828, from: 1207 };
/** The light is a little stronger up close. */
const CLOSE_GAIN = 1.05;
const SELECTED_FROM = 1207;

const travelled = ({ speed, from }: typeof WIDE_PACE, frame: number): number => speed * (frame - from);

export function draw(stage: Stage, frame: number): void {
  if (frame < CLOSE_FROM) drawWide(stage, frame);
  else drawClose(stage, frame);
}

function drawWide(stage: Stage, frame: number): void {
  const { x, y, zoom } = track.group("wide", ["x", "y", "zoom"], frame);
  const panel = within(SCREEN, x, y, zoom);
  drawFlowPanel(stage, panel, WIDE_PANEL, WIDE_FLOW, travelled(WIDE_PACE, frame));
  drawHint(stage, within(panel, HINT.x, HINT.y), HINT.alpha);
  drawTools(stage, panel, TOOLS);
  drawButton(stage, within(panel, BUTTON_PLACE.x, BUTTON_PLACE.y), { layout: BUTTON });
  drawHeadline(stage, panel, track, frame);
  drawStar(stage, panel, frame);
  drawChips(stage, within(panel, CHIPS.x, CHIPS.y));
}

function drawTools(stage: Stage, plane: Plane, tools: Tools): void {
  for (const name of ["mic", "add_circle"] as const) drawTool(stage, plane, name, 0, tools);
}

/** It turns upright while it grows. */
function drawStar(stage: Stage, panel: Plane, frame: number): void {
  const { size, turn, alpha } = track.group("star", ["size", "turn", "alpha"], frame);
  if (alpha === 0) return;
  const own = rotated(within(panel, STAR.x, STAR.y, size), turn);
  stage.stroke(own, SPARKLE, STAR.line / size, STAR_PAINT, alpha);
}

function drawClose(stage: Stage, frame: number): void {
  const row = within(SCREEN, CLOSE.x, track.at("close.y", frame), CLOSE.zoom);
  const panel = within(row, CLOSE_PANEL_PLACE.x, CLOSE_PANEL_PLACE.y);
  drawFlowPanel(stage, panel, CLOSE_PANEL, CLOSE_FLOW, travelled(CLOSE_PACE, frame), CLOSE_GAIN);
  drawTools(stage, row, CLOSE_TOOLS);
  drawChips(stage, row, { android: { selected: frame < SELECTED_FROM ? 0 : 1, press: track.at("press", frame) } });
  const { x, y, size, turn } = track.group("pointer", ["x", "y", "size", "turn"], frame);
  drawPointer(stage, SCREEN, x, y, size, turn);
}
