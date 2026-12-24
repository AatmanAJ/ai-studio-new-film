/** Gradients that follow an ease instead of a straight line. */
import { withAlpha } from "./color.ts";
import { smooth, type Ease } from "./ease.ts";
import type { Stops } from "./stage.ts";

/** Straight pieces that stand in for the curve. */
const PIECES = 10;

/** One colour, from opacity `from` to opacity `to`. */
export const fade = (color: string, from: number, to: number, ease: Ease = smooth): Stops =>
  Array.from({ length: PIECES + 1 }, (_, i) => {
    const t = i / PIECES;
    return [t, withAlpha(color, from + (to - from) * ease(t))] as const;
  });
