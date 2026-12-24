/** The four-pointed star of Gemini: hollow sides between tips that are just barely round. */
import { parsePath } from "../engine/path.ts";

/** One unit from the middle to each tip. */
export const SPARKLE = parsePath(`
  M-.0488-1.0136 A.0506 .0506 0 0 1 .0488-1.0136 A1.387 1.387 0 0 0 1.0136-.0488
  A.0506 .0506 0 0 1 1.0136 .0488 A1.387 1.387 0 0 0 .0488 1.0136
  A.0506 .0506 0 0 1 -.0488 1.0136 A1.387 1.387 0 0 0 -1.0136 .0488
  A.0506 .0506 0 0 1 -1.0136-.0488 A1.387 1.387 0 0 0 -.0488-1.0136 Z`);
