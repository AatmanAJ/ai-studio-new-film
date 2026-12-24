/** The mark comes back as a cutout with coloured light behind it, fills with colour, and signs the film off. */
import { SCREEN } from "../engine/geometry.ts";
import type { Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import type { TextStyle } from "../engine/type.ts";
import { drawMarkAt, drawName } from "../parts/lockup.ts";
import data from "../tracks/finale.json" with { type: "json" };
import { drawBacklight } from "./finale/backlight.ts";

const track = new Tracks(data);

const CUTS = {
  /** The first frame in which the mark shows its own colours. */
  colors: 1914,
  /** The last light behind it is gone. */
  dark: 1918,
  name: 1934,
  address: 1973,
  /** The film ends on black. */
  end: 2039,
} as const;

const ADDRESS = "aistudio.google.com";
const ADDRESS_STYLE: TextStyle = { font: "sans", size: 81.93 };
const ADDRESS_X = 587.53;
const ADDRESS_COLOR = "#a9a9a9";

export function draw(stage: Stage, frame: number): void {
  if (frame >= CUTS.end) return;
  const mark = track.group("mark", ["x", "y", "w"], frame);
  if (frame < CUTS.dark) drawBacklight(stage, track, mark, frame);
  if (frame >= CUTS.name) drawName(stage, mark, { x: track.at("name.x", frame), size: 1 });
  if (frame >= CUTS.colors) drawMarkAt(stage, mark, track.at("mark.age", frame));
  if (frame >= CUTS.address) stage.text(SCREEN, ADDRESS, ADDRESS_X, track.at("address.y", frame), ADDRESS_STYLE, ADDRESS_COLOR);
}
