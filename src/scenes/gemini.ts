/**
 * The wish has been sent. A blue star shoots up and becomes the one in Gemini's reply, a wave of colour rises, and the
 * card below the reply grows into a dialog that asks to connect Google Sheets.
 */
import { rotated, SCREEN, within } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { SPARKLE } from "../parts/sparkle.ts";
import { BORDERS, CREST, drawWave } from "../parts/wave.ts";
import data from "../tracks/gemini.json" with { type: "json" };
import { drawCard, drawContents, drawGrowingEdge, drawIcon, drawInside } from "./gemini/dialog.ts";
import { drawReply } from "./gemini/reply.ts";
import { draw as drawPrompt } from "./prompt.ts";

const track = new Tracks(data);

const CUTS = {
  /** The prompt box is gone. */
  prompt: 461,
  reply: 482,
  dialog: 534,
  /** The camera jumps closer. */
  close: 561,
} as const;

const STAR_BLUE = "#4285f4";
const STAR_GLOW = { spread: 14, gain: 1.05 };

export function draw(stage: Stage, frame: number): void {
  if (frame < CUTS.prompt) drawPrompt(stage, frame);
  if (frame < CUTS.reply) return drawRisingStar(stage, frame);
  if (frame < CUTS.dialog) {
    drawReply(stage, track, frame);
    drawCard(stage, track, frame);
    drawLight(stage, frame);
    drawGrowingEdge(stage, track, frame);
    return drawIcon(stage, track, frame);
  }
  if (frame < CUTS.close) drawLight(stage, frame);
  drawInside(stage, track, frame);
  if (frame >= CUTS.close) drawLight(stage, frame, true);
  drawContents(stage, track, frame);
  stage.defocus(track.at("view.blur", frame), { linear: true });
}

function drawLight(stage: Stage, frame: number, covers = false): void {
  drawWave(stage, track.group("wave", [...BORDERS, ...CREST, "floor"], frame), covers);
}

function drawRisingStar(stage: Stage, frame: number): void {
  const { x, y, size, turn, blur } = track.group("star", ["x", "y", "size", "turn", "blur"], frame);
  const plane = rotated(within(SCREEN, x, y, size), (turn * Math.PI) / 180);
  const draw = (on: Stage): void => on.fill(plane, SPARKLE, STAR_BLUE);
  stage.glow(STAR_GLOW, draw);
  stage.layer({ blur }, draw);
}
