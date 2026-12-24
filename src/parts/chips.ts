/**
 * The row of suggestions under the composer: four dark pills with an icon and a wish on each, and an arrow for more. The
 * last one fades out towards the arrow. Measured from the top left corner of the first chip, in the composer's units, so
 * the row usually hangs on a plane `within` the composer's, some 335 units below its top.
 */
import { within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { polyline, roundedRect } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";
import { drawAndroid, drawBanana, drawDrops, drawVoice } from "./chip-icons.ts";

const CHIP_HEIGHT = 65.1;
const TEXT = { size: 24.48, left: 63 };
const FILL = "#252525";
const GREY = "#d6d6d6";

export type ChipName = "android" | "database" | "banana" | "voice";

interface Chip {
  readonly label: string;
  readonly left: number;
  readonly width: number;
  readonly baseline: number;
  readonly color: string;
  /** The icon's box, from the chip's top left corner. */
  readonly icon: { readonly draw: (stage: Stage, plane: Plane) => void; readonly at: Vec2 };
}

const CHIPS: Readonly<Record<ChipName, Chip>> = {
  android: { label: "Build an Android app", left: 0, width: 324.1, baseline: 41.1, color: WHITE, icon: { draw: drawAndroid, at: [14, 10] } },
  database: { label: "Add database and auth", left: 344.9, width: 354.9, baseline: 40.3, color: GREY, icon: { draw: drawDrops, at: [13.1, 12.95] } },
  banana: { label: "Nano Banana 2", left: 720.7, width: 260.2, baseline: 41.35, color: GREY, icon: { draw: drawBanana, at: [19.3, 10] } },
  voice: { label: "Create conversational voice apps", left: 1001.3, width: 480, baseline: 40.5, color: GREY, icon: { draw: drawVoice, at: [18.7, 10] } },
};

export interface ChipState {
  /** From dark (0) to the light grey of a chosen chip (1). */
  readonly selected?: number;
  /** Its size while it is pressed, about its own middle. */
  readonly press?: number;
}

/** The light on a chosen chip: darkest near the top, a third of the way along. */
const SELECTED: Paint = {
  center: [85, -7],
  radius: 200,
  stops: [[0, "#4b4b4b"], [0.14, "#4d4d4d"], [0.28, "#505050"], [0.56, "#585858"], [0.84, "#606060"], [1, "#646464"]],
};

/** The last chip is gone where the arrow stands. */
const FADE = { from: [1195, 0], to: [1480, 0], stops: fade(WHITE, 1, 0) } as const;
const ARROW = { points: [[1440.1, 20.85], [1451.85, 32.6], [1440.1, 44.35]], line: 4 } as const;

export function drawChips(stage: Stage, plane: Plane, states: Partial<Record<ChipName, ChipState>> = {}): void {
  for (const name of ["android", "database", "banana"] as const) drawChip(stage, plane, CHIPS[name], states[name]);
  stage.masked(plane, FADE, (on) => drawChip(on, plane, CHIPS.voice, states.voice));
  stage.stroke(plane, polyline(ARROW.points), ARROW.line, GREY, 1, "butt", "miter");
}

function drawChip(stage: Stage, plane: Plane, chip: Chip, { selected = 0, press = 1 }: ChipState = {}): void {
  const { left, width, icon } = chip;
  const inset = (1 - press) / 2;
  const own = within(plane, left + width * inset, CHIP_HEIGHT * inset, press);
  const pill = roundedRect(0, 0, width, CHIP_HEIGHT, CHIP_HEIGHT / 2);
  stage.fill(own, pill, FILL);
  stage.fill(own, pill, SELECTED, selected);
  icon.draw(stage, within(own, ...icon.at));
  stage.text(own, chip.label, TEXT.left, chip.baseline, { size: TEXT.size }, chip.color);
}
