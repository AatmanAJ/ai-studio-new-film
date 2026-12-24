/** Interface icons from Material Symbols (Apache 2.0). `tools/fetch_symbols.py` adds more. */
import { within, type Plane } from "../engine/geometry.ts";
import { parsePath, type Path } from "../engine/path.ts";
import type { Paint, Stage } from "../engine/stage.ts";
import outlines from "./symbols.json" with { type: "json" };

export type SymbolName = keyof typeof outlines;

/** The square they are drawn in: x from 0 to 960, y from -960 to 0. */
const BOX = 960;
const cache = new Map<SymbolName, Path>();

function outline(name: SymbolName): Path {
  const path = cache.get(name) ?? parsePath(outlines[name]);
  cache.set(name, path);
  return path;
}

/** One icon, its box `size` units wide and centred at (x, y). */
export function drawSymbol(stage: Stage, plane: Plane, name: SymbolName, x: number, y: number, size: number, paint: Paint, alpha = 1): void {
  const unit = size / BOX;
  stage.fill(within(plane, x - size / 2, y + size / 2, unit), outline(name), paint, alpha);
}
