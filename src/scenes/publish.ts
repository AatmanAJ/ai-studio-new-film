/**
 * "Publish without a credit card". The first word falls out of the dark and makes room for a small tile with a rocket;
 * "without" slides out from behind the tile, and the rest rises word by word on a second line.
 */
import { mixColor } from "../engine/color.ts";
import { clamp, easeOut } from "../engine/ease.ts";
import { SCREEN, type Vec2 } from "../engine/geometry.ts";
import { rect } from "../engine/path.ts";
import { fade } from "../engine/ramp.ts";
import { HEIGHT, WIDTH, type Stage } from "../engine/stage.ts";
import { Tracks } from "../engine/track.ts";
import { advances } from "../engine/type.ts";
import { TITLE_BLUE, WHITE } from "../palette.ts";
import { drawRocketTile, drawTileGlow } from "../parts/rocket-tile.ts";
import data from "../tracks/publish.json" with { type: "json" };

const track = new Tracks(data);

const FONT = { font: "sansMedium", tracking: -0.018 } as const;

/** The frame at which the first letter of a word starts to turn from blue to white. Each letter follows a frame later. */
const TURNS_WHITE = { publish: 722.85, without: 774 } as const;
const WASH_FRAMES = 7.1;
/** The last letter stops just short of white. */
const LAST_LETTER = 0.96;

/** The first word lands letter by letter: this much blur for every letter a letter is away from landing. */
const BLUR_PER_LETTER = 1.15;
const MOST_BLUR = 6;

const WITHOUT_SIZE = 110.13;
/** The second word is still in the shade where it comes out from under the tile: from here to here, off the tile's middle. */
const SHADE = [65, 150] as const;

const SECOND_LINE = {
  x: 662,
  size: 110.09,
  text: "a credit card",
  /** Each word, with its place in the line and the frame it rises in. */
  words: [["a", 0, 794], ["credit", 2, 797], ["card", 9, 800]],
  /** The words come up from behind an edge this far below the baseline. */
  edge: 13.3,
} as const;

export function draw(stage: Stage, frame: number): void {
  if (frame < track.start("publish.x")) return;
  if (frame >= track.start("without.x")) drawWithout(stage, frame);
  if (frame >= track.start("tile.x")) drawTileAndGlow(stage, frame);
  drawPublish(stage, frame);
  if (frame >= track.start("line.y")) drawSecondLine(stage, frame);
}

function drawPublish(stage: Stage, frame: number): void {
  const { x, y, size, sharp } = track.group("publish", ["x", "y", "size", "sharp"], frame);
  drawWord(stage, "Publish", x, y, size, frame - TURNS_WHITE.publish, (letter) =>
    clamp(BLUR_PER_LETTER * (letter - sharp), 0, MOST_BLUR));
}

function drawWithout(stage: Stage, frame: number): void {
  const { x, y, edge } = track.group("without", ["x", "y", "edge"], frame);
  const tile = track.at("tile.x", frame);
  const [from, to] = SHADE.map((distance): Vec2 => [tile + distance, 0]);
  stage.masked(SCREEN, { from, to, stops: fade(WHITE, edge, 1, easeOut) }, (on) =>
    drawWord(on, "without", x, y, WITHOUT_SIZE, frame - TURNS_WHITE.without));
}

/** A word whose letters turn white one after the other. */
function drawWord(stage: Stage, word: string, x: number, y: number, size: number, age: number, blur?: (letter: number) => number): void {
  const pens = advances(FONT.font, word, FONT.tracking);
  Array.from(word).forEach((letter, i) => {
    const white = clamp((age - i) / WASH_FRAMES, 0, i === word.length - 1 ? LAST_LETTER : 1);
    stage.layer({ blur: blur?.(i) }, (on) =>
      on.text(SCREEN, letter, x + pens[i] * size, y, { ...FONT, size }, mixColor(TITLE_BLUE, WHITE, white)));
  });
}

function drawTileAndGlow(stage: Stage, frame: number): void {
  const tile = track.group("tile", ["x", "y", "w"], frame);
  drawTileGlow(stage, tile, track.group("glow", ["turn", "scale", "gain"], frame));
  drawRocketTile(stage, tile, track.at("rocket.scale", frame));
}

function drawSecondLine(stage: Stage, frame: number): void {
  const { x, size, text, words, edge } = SECOND_LINE;
  const y = track.at("line.y", frame);
  const pens = advances(FONT.font, text, FONT.tracking);
  stage.clipped(SCREEN, rect(0, 0, WIDTH, Math.min(HEIGHT, y + edge)), () => {
    for (const [word, place, start] of words) {
      if (frame < start + track.start("word.drop")) continue;
      const { drop, alpha } = track.group("word", ["drop", "alpha"], frame - start);
      stage.text(SCREEN, word, x + pens[place] * size, y + drop, { ...FONT, size }, WHITE, alpha);
    }
  });
}
