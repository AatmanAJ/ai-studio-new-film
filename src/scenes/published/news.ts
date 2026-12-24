/** "Expense tracker is published!" under the tile, which starts before the rocket has quite gone. */
import type { Stage } from "../../engine/stage.ts";
import { Tracks } from "../../engine/track.ts";
import { drawTitle, type Edge } from "../../parts/title.ts";
import data from "../../tracks/published.json" with { type: "json" };

const track = new Tracks(data);

const NEWS = "Expense tracker is published!";
/** The line is complete from this frame on. */
const WHOLE = 999;

const edge = (name: string, frame: number): Edge => ({
  from: track.at(`${name}.from`, frame), span: track.at(`${name}.span`, frame), slant: track.at(`${name}.slant`, frame),
});

export function drawNews(stage: Stage, frame: number): void {
  const { x, y, size, alpha } = track.group("news", ["x", "y", "size", "alpha"], frame);
  stage.faded(alpha, () => drawTitle(stage, NEWS, x, y, { font: "uiSemiBold", size }, {
    wash: edge("wash", frame),
    reveal: frame < WHOLE ? edge("reveal", frame) : undefined,
  }));
}
