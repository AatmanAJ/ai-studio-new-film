/** Gemini's reply: its star and name, and a sentence whose words float up one after the other. */
import { SCREEN, within } from "../../engine/geometry.ts";
import { withAlpha } from "../../engine/color.ts";
import type { Paint, Stage, Stops } from "../../engine/stage.ts";
import type { Tracks } from "../../engine/track.ts";
import { measure } from "../../engine/type.ts";
import { WHITE } from "../../palette.ts";
import { SPARKLE } from "../../parts/sparkle.ts";

/** Everything here is placed from the left end of the name's baseline. */
const NAME = { text: "Gemini", style: { size: 46 }, color: "#9b9b9b" } as const;
const STAR = { x: -49.6, y: -16.4, size: 22.3 };
const STAR_PAINT: Paint = { from: [-1, 0], to: [1, 0], stops: [[0, "#1a88fa"], [0.5, "#2994f0"], [1, "#3ba0ea"]] };
/** What the star is tinted with as it arrives. */
const STAR_HAZE = "#4fc0e0";

/** Two halos, close and wide: how far they reach and how bright they are at first. */
const HALOS = [
  { spread: 16, name: 0.76, star: 0.4 },
  { spread: 48, name: 1.7, star: 1.05 },
] as const;

const SENTENCE = { x: -84.3, y: 116.85, style: { size: 60 } } as const;
const WORDS = [
  ["ive", "I've "], ["initiated", "initiated "], ["the", "the "], ["google", "Google "], ["sheets", "Sheets "], ["setup", "setup."],
] as const;

export function drawReply(stage: Stage, track: Tracks, frame: number): void {
  const { x, y, zoom, light, haze } = track.group("label", ["x", "y", "zoom", "light", "haze"], frame);
  const plane = within(SCREEN, x, y, zoom);
  const star = within(plane, STAR.x, STAR.y, STAR.size);
  const drawName = (on: Stage): void => on.text(plane, NAME.text, 0, 0, NAME.style, NAME.color);
  const drawStar = (on: Stage): void => {
    on.fill(star, SPARKLE, STAR_PAINT);
    on.fill(star, SPARKLE, STAR_HAZE, haze / 2);
  };
  for (const halo of HALOS) {
    stage.glow({ spread: halo.spread * zoom, gain: halo.name * light }, drawName);
    stage.glow({ spread: halo.spread * zoom, gain: halo.star * light }, drawStar);
  }
  drawName(stage);
  drawStar(stage);

  let left: number = SENTENCE.x;
  for (const [channel, word] of WORDS) {
    const width = measure(word, SENTENCE.style);
    const state = track.group(channel, ["rise", "left", "right"], frame);
    const paint: Paint = { from: [left, 0], to: [left + width, 0], stops: brightness(state.left, state.right) };
    stage.text(plane, word, left, SENTENCE.y + state.rise, SENTENCE.style, paint);
    left += width;
  }
}

/** Each word is brighter on the left, where its light comes from. Below 0 on the right, it ends inside the word. */
function brightness(left: number, right: number): Stops {
  const reach = right < 0 ? left / (left - right) : 1;
  return [[0, withAlpha(WHITE, left)], [reach, withAlpha(WHITE, Math.max(0, right))]];
}
