/**
 * A close look at the editor's toolbar, with the expense app running below it. The pointer comes up from the dashboard,
 * lands on "Publish" and the button lights up; then the shot pulls away and goes out of focus.
 */
import { SCREEN, within, type Plane } from "../engine/geometry.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { drawPointer } from "../parts/pointer.ts";
import data from "../tracks/toolbar.json" with { type: "json" };
import { drawPage } from "./toolbar/page.ts";
import { drawFrame, drawToolbar } from "./toolbar/panel.ts";

const track = new Tracks(data);

/** The click on "Publish". */
const LIT = 859;

export function draw(stage: Stage, frame: number): void {
  const editor = camera(frame);
  drawToolbar(stage, editor, { press: track.at("press", frame), lit: frame >= LIT });
  drawPage(stage, editor);
  drawFrame(stage, editor);
  const { x, y, size, turn } = track.group("cursor", ["x", "y", "size", "turn"], frame);
  drawPointer(stage, SCREEN, x, y, size, (turn * Math.PI) / 180);
  stage.defocus(track.at("blur", frame));
}

/** The editor is laid out as it stands on the screen at rest, and zoomed about the middle of the frame. */
function camera(frame: number): Plane {
  const { y, zoom } = track.group("camera", ["y", "zoom"], frame);
  return within(SCREEN, (WIDTH / 2) * (1 - zoom), (HEIGHT / 2) * (1 - zoom) + y, zoom);
}
