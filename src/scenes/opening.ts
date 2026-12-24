/** "Everything new in", then the mark draws the name out from behind itself and both rush off to the left. */
import { SCREEN } from "../engine/geometry.ts";
import { progress } from "../engine/ease.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { WHITE } from "../palette.ts";
import { drawMarkAt, drawName } from "../parts/lockup.ts";
import { acrossLine, drawTitle, type Edge, type TitleStyle } from "../parts/title.ts";
import { UNITS_PER_MARK } from "../parts/wordmark.ts";
import data from "../tracks/opening.json" with { type: "json" };

const track = new Tracks(data);

const TITLE = "Everything new in";
const TITLE_STYLE: TitleStyle = { font: "sansMedium", size: 94.85, tracking: -0.0057 };
const TITLE_BASELINE = 552.2;
/** The title is complete from the first of these frames and starts to go at the second. */
const TITLE_WHOLE = { from: 15, to: 25 };
const TITLE_GONE = 32;

const MARK_IN = 33;
/** The mark reaches full strength over this many frames. */
const MARK_FADE = 3;
const WORDMARK_IN = 52;
const EXIT = 84;
const EXIT_BASELINE = 582;
/** From here on the frame is black. */
const GONE = 99;

const edge = (name: string, frame: number): Edge => ({
  from: track.at(`${name}.from`, frame), span: track.at(`${name}.span`, frame), slant: track.at(`${name}.slant`, frame),
});

export function draw(stage: Stage, frame: number): void {
  if (frame < TITLE_GONE) drawLine(stage, frame);
  if (frame <= MARK_IN || frame >= GONE) return;
  if (frame < EXIT) return drawLockup(stage, frame);
  // The way out: everything dims from the left as it runs into the dark.
  const { from, span, slant } = edge("exit", frame);
  const mask = acrossLine(0, EXIT_BASELINE, 1, { from, span, slant });
  stage.masked(SCREEN, { ...mask, stops: [[0, "rgba(255,255,255,0)"], [1, WHITE]] }, (on) => drawLockup(on, frame));
}

function drawLine(stage: Stage, frame: number): void {
  if (frame < track.start("title.x")) return;
  const wash = { from: track.at("tint.from", frame), span: track.at("tint.span", frame) };
  const state = {
    wash,
    reveal: frame < TITLE_WHOLE.from ? edge("reveal", frame) : undefined,
    hide: frame >= TITLE_WHOLE.to ? edge("hide", frame) : undefined,
  };
  drawTitle(stage, TITLE, track.at("title.x", frame), TITLE_BASELINE, TITLE_STYLE, state);
}

function drawLockup(stage: Stage, frame: number): void {
  const mark = track.group("mark", ["x", "y", "w"], frame);
  if (frame >= WORDMARK_IN) drawName(stage, mark, { x: track.at("wordmark.x", frame), size: mark.w / UNITS_PER_MARK });
  stage.layer({ alpha: progress(frame, MARK_IN, MARK_IN + MARK_FADE) }, (on) => drawMarkAt(on, mark, frame - MARK_IN - 1));
}
