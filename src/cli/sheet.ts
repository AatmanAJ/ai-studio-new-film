/**
 * A timecoded contact sheet, read back from the finished film (not from the renderer):
 * `npm run sheet [-- --film out/ai-studio-new-film.mp4 --every 30 --columns 8 --out out/contact-sheet.jpg]`
 */
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { fileURLToPath } from "node:url";
import { timecode, sceneAt } from "../film.ts";
import { ffmpeg } from "./ffmpeg.ts";

const { values } = parseArgs({
  options: {
    film: { type: "string", default: "out/ai-studio-new-film.mp4" },
    every: { type: "string", default: "30" },
    columns: { type: "string", default: "8" },
    width: { type: "string", default: "384" },
    out: { type: "string", default: "out/contact-sheet.jpg" },
  },
});
const every = Number(values.every);
const columns = Number(values.columns);
const width = Number(values.width);
const height = Math.round((width * 9) / 16);
const GAP = 12;
const LABEL = 30;

GlobalFonts.registerFromPath(fileURLToPath(new URL("../../assets/fonts/Inter-Regular.ttf", import.meta.url)), "Label");
const dir = mkdtempSync(join(tmpdir(), "sheet-"));
try {
  ffmpeg("-i", values.film, "-vf", `select=not(mod(n\\,${every})),scale=${width}:${height}`, "-fps_mode", "vfr", join(dir, "%05d.png"));
  const files = readdirSync(dir).sort();
  const rows = Math.ceil(files.length / columns);
  const sheet = createCanvas(columns * (width + GAP) + GAP, rows * (height + LABEL + GAP) + GAP);
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#161616";
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.font = "15px Label";
  for (const [i, file] of files.entries()) {
    const frame = i * every;
    const x = GAP + (i % columns) * (width + GAP);
    const y = GAP + Math.floor(i / columns) * (height + LABEL + GAP);
    ctx.drawImage(await loadImage(join(dir, file)), x, y);
    ctx.fillStyle = "#f2f2f2";
    ctx.fillText(timecode(frame), x, y + height + 20);
    ctx.fillStyle = "#8a8a8a";
    ctx.fillText(`f${frame} ${sceneAt(frame).name}`, x + 100, y + height + 20);
  }
  writeFileSync(values.out, await sheet.encode("jpeg", 90));
  console.log(`${values.out}: ${files.length} frames, one every ${every}`);
} finally {
  rmSync(dir, { recursive: true });
}
