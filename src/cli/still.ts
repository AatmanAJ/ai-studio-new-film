/** Render single frames to PNG: `npm run still -- 120 480 1890 [--out dir]` */
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { prepare, openStage } from "../engine/node.ts";
import { openFilm } from "../film.ts";
import { parseFrames } from "./frames.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string", default: "out/stills" }, scale: { type: "string", default: "1" } },
});

prepare();
mkdirSync(values.out, { recursive: true });
const { canvas, stage } = openStage(Number(values.scale));
const frames = parseFrames(positionals);
const drawFrame = await openFilm(frames);
for (const frame of frames) {
  drawFrame(stage, frame);
  const file = `${values.out}/${String(frame).padStart(5, "0")}.png`;
  writeFileSync(file, await canvas.encode("png"));
}
