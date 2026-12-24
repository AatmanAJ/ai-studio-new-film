/**
 * The Google apps that the film connects to, drawn flat. Each icon is centred on the origin of its own plane, roughly
 * 320 units across; the scenes give the planes their depth and the icons their light.
 */
import { asDisplayP3 } from "../engine/color.ts";
import { localScale, rotated, within, type Plane, type Vec2 } from "../engine/geometry.ts";
import { circle, line, parsePath, polyline, rect, roundedRect, type Path } from "../engine/path.ts";
import { straight, type Ease } from "../engine/ease.ts";
import { fade } from "../engine/ramp.ts";
import type { Paint, Stage, Stops } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";

export type AppIcon = (pen: Pen) => void;

/** Draws on one plane, in colours that are either vivid or in the washed-out look of the film's 3D shots. */
class Pen {
  readonly stage: Stage;
  readonly plane: Plane;
  readonly muted: boolean;

  constructor(stage: Stage, plane: Plane, muted: boolean) {
    this.stage = stage;
    this.plane = plane;
    this.muted = muted;
  }

  fill(path: Path, paint: Paint): void {
    this.stage.fill(this.plane, path, this.toned(paint));
  }

  stroke(path: Path, width: number, paint: Paint): void {
    this.stage.stroke(this.plane, path, width, this.toned(paint), 1, "round");
  }

  /** A colour that is full at `center` and gone at `radius`. */
  blush(path: Path, center: Vec2, radius: number, color: string): void {
    this.stage.fill(this.plane, path, { center, radius, stops: fade(this.tone(color), 1, 0) });
  }

  /** The same colour, faded along a line instead. */
  veil(path: Path, from: Vec2, to: Vec2, color: string, ease?: Ease): void {
    this.stage.fill(this.plane, path, { from, to, stops: fade(this.tone(color), 1, 0, ease) });
  }

  /** What `draw` paints is cut to the path. */
  within(path: Path, draw: () => void): void {
    this.stage.clipped(this.plane, path, draw);
  }

  /** What `draw` paints is blurred by `sigma` of the icon's own units. */
  soft(sigma: number, draw: (pen: Pen) => void): void {
    const blur = sigma * localScale(this.plane, [0, 0]);
    this.stage.layer({ blur }, (on) => draw(new Pen(on, this.plane, this.muted)));
  }

  turned(degrees: number): Pen {
    return new Pen(this.stage, rotated(this.plane, (degrees * Math.PI) / 180), this.muted);
  }

  private tone(color: string): string {
    return this.muted ? asDisplayP3(color) : color;
  }

  private toned(paint: Paint): Paint {
    if (typeof paint === "string") return this.tone(paint);
    const stops: Stops = paint.stops.map(([offset, color]) => [offset, this.tone(color)]);
    return { ...paint, stops };
  }
}

/** Draws `icon` centred at (x, y), `size` plane units for every 320 of its own. */
export function drawAppIcon(stage: Stage, plane: Plane, icon: AppIcon, x: number, y: number, size: number, muted = false): void {
  icon(new Pen(stage, within(plane, x, y, size / ICON_UNITS), muted));
}
export const ICON_UNITS = 320;

export const sheets: AppIcon = (pen) => {
  const card = roundedRect(-171, -150, 374, 298, 44);
  pen.fill(roundedRect(-209, -117, 130, 235, 45), "#009750");
  pen.fill(card, "#0dba5f");
  // A patch of sky blue enters from the left and stops short of the top and bottom edges.
  pen.veil(card, [-150, 0], [95, 0], "#75c8fc", straight);
  pen.veil(card, [0, -141], [0, -88], "#0dba5f");
  pen.veil(card, [0, 146], [0, 90], "#0dba5f");
  pen.stroke(line([-39, 56], [157, 56]), 28, WHITE);
  pen.stroke(line([110, -49], [110, 100]), 28, WHITE);
};

export const keep: AppIcon = (pen) => {
  const bulb = circle(1, -36, 146);
  const stem = parsePath("M-65 89H68V117A66 66 0 0 1 2 183H1A66 66 0 0 1 -65 117Z");
  pen.fill(bulb, {
    center: [1, 88], radius: 270,
    stops: [[0, "#ffee42"], [0.42, "#ffee3c"], [0.5, "#ffe830"], [0.6, "#fedb2a"], [0.75, "#fecc14"], [0.87, "#fec406"], [1, "#febe00"]],
  });
  // The socket lights the glass above it pink.
  pen.within(bulb, () => pen.soft(8, (on) => on.veil(roundedRect(-66, -78, 134, 220, [67, 67, 0, 0]), [0, 30], [0, -75], "#ffb7e1")));
  pen.fill(roundedRect(-37, 36, 77, 53, 26), WHITE);
  pen.fill(stem, "#f5a000");
};

export const tasks: AppIcon = (pen) => {
  pen.fill(roundedRect(-137, -102, 276, 271, 128), "#bbe0fe");
  pen.fill(roundedRect(-161, -144, 324, 283, 141), { from: [0, -10], to: [0, 130], stops: [[0, "#3385fe"], [1, "#a3a6ff"]] });
  pen.stroke(polyline([[-65, -3], [-18, 42], [80, -54]]), 22, WHITE);
};

const MEET_BODY: Path = roundedRect(-174, -140, 256, 277, [85, 40, 40, 40]);

export const meet: AppIcon = (pen) => {
  pen.fill(parsePath("M82 -54L139.9 -96.3A24 24 0 0 1 178 -77V80A24 24 0 0 1 140.5 99.7L82 60Z"), {
    from: [82, 0], to: [178, 0], stops: [[0, "#f7a000"], [1, "#fbaf10"]],
  });
  pen.fill(MEET_BODY, { from: [-174, 0], to: [82, 0], stops: [[0, "#fec900"], [0.45, "#fed20a"], [1, "#ffdc3c"]] });
  if (pen.muted) pen.blush(MEET_BODY, [83, 0], 115, "#ffbad3");
  pen.fill(circle(-115, 77, 28), WHITE);
};

/** Half the width of the ribbon that makes the envelope's flap. */
const FLAP = 32.5;

export const gmail: AppIcon = (pen) => {
  pen.fill(roundedRect(-160, -96, 69, 221, [0, 0, 8, 18]), "#fb403d");
  pen.fill(roundedRect(91, -96, 70, 220, [0, 0, 18, 8]), {
    from: [0, -52], to: [0, 98],
    stops: [
      [0, "#3cc567"], [0.29, "#15ba68"], [0.37, "#14b679"], [0.52, "#10ada4"], [0.68, "#0ca3c9"], [0.83, "#279ae8"], [1, "#3b8cff"],
    ],
  });
  const flap = parsePath(
    `M-105 -121.2L0 -33.3L105 -121.2A${FLAP} ${FLAP} 0 0 1 147 -71.2L8 46Q0 53 -8 46L-147 -71.2A${FLAP} ${FLAP} 0 0 1 -105 -121.2Z`,
  );
  pen.fill(flap, {
    from: [-160, 0], to: [160, 0],
    stops: [
      [0.07, "#fd629f"], [0.11, "#ff5d90"], [0.19, "#fe4f6f"], [0.28, "#fd4449"], [0.31, "#f93f3b"], [0.62, "#f93f3b"], [0.69, "#fc4d35"],
      [0.74, "#fc622d"], [0.79, "#fc8022"], [0.84, "#fda116"], [0.89, "#febc0a"], [0.97, "#ffd618"],
    ],
  });
};

export const drive: AppIcon = (pen) => {
  pen.fill(parsePath("M-124 -3L-58 -112A68 68 0 0 1 59 -112L87 -65L53 -3Z"), {
    from: [-97, -17], to: [-38.6, -49.8], stops: [[0, "#77c8fe"], [1, "#0dbb5d"]],
  });
  pen.fill(parsePath("M-124 -3H-53L35 148H-89A70 70 0 0 1 -149 42Z"), {
    from: [-52, 102], to: [11.6, 137.8], stops: [[0, "#3085fe"], [1, "#a6a5ff"]],
  });
  pen.fill(parsePath("M87 -65L148 42A70 70 0 0 1 88 148H35L-0.7 86.9Z"), {
    from: [40, 20], to: [150, 87], stops: [[0, "#fecb02"], [1, "#ffe01c"]],
  });
};

export const slides: AppIcon = (pen) => {
  const back = roundedRect(-143, -135, 286, 270, 45);
  const leaning = pen.turned(-10.6);
  leaning.fill(back, "#ffd916");
  leaning.blush(back, [-90, 130], 170, "#febd2c");
  pen.within(rect(-160, 90, 320, 60), () => leaning.blush(back, [54, 157], 180, "#fda8e4"));
  pen.fill(roundedRect(-159, -119, 317, 240, 36), {
    from: [0, -30], to: [29.8, 119],
    stops: [[0, "#ffbf04"], [0.26, "#ffc50e"], [0.54, "#ffcf20"], [0.77, "#ffdd35"], [1, "#ffed4e"]],
  });
  pen.stage.stroke(pen.plane, roundedRect(-99, -60, 197, 121, 4), 22, WHITE);
};

export const forms: AppIcon = (pen) => {
  const row = (y: number, dot: string, pill: Paint): void => {
    pen.fill(circle(-101, y, 49), dot);
    pen.fill(roundedRect(-52, y - 48.5, 200, 97, 48.5), pill);
  };
  row(-97, "#7270fe", { from: [-52, 0], to: [30, 0], stops: [[0, "#66acff"], [0.2, "#66a8ff"], [0.45, "#6c97ff"], [0.75, "#7278ff"], [1, "#7270fe"]] });
  row(0, "#5846e4", "#5846e4");
  row(97, "#b8befd", "#959bfe");
  pen.fill(circle(-101, -97, 23.5), WHITE);
  pen.stroke(line([-2, -97], [100, -97]), 24, WHITE);
};

export const calendar: AppIcon = (pen) => {
  pen.fill(roundedRect(-122, -180, 244, 90, 40), "#bbe0fe");
  pen.fill(
    parsePath("M-120 -156H120Q168 -156 164 -112L152 12L164 124Q168 168 120 168H-120Q-168 168 -164 124L-152 12L-164 -112Q-168 -156 -120 -156Z"),
    { from: [0, 12], to: [0, 168], stops: [[0, "#4e9aff"], [1, "#3d8bf7"]] },
  );
  const top = parsePath("M-120 -156H120Q168 -156 164 -112L152 12H-152L-164 -112Q-168 -156 -120 -156Z");
  pen.fill(top, "#4693fb");
  pen.blush(top, [20, -110], 190, "#7f9ef9");
  pen.fill(THIRTY_ONE, WHITE);
};

/** The date on the calendar: a 3 and a 1 in round strokes, as an outline. */
const THIRTY_ONE: Path = parsePath(
  "M-97 -52Q-85 -76 -55 -76Q-16 -76 -16 -42Q-16 -18 -38 -9Q-10 0 -10 30Q-10 72 -56 72Q-90 72 -101 41L-81 33Q-75 52 -55 52Q-32 52 -32 29Q-32 4 -62 4H-73V-16H-62Q-38 -16 -38 -38Q-38 -56 -56 -56Q-72 -56 -78 -42Z"
  + "M58 72V-47L25 -24L14 -41L64 -76H80V72Z",
);
