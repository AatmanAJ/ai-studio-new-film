/**
 * Side-by-side check against reference frames.
 * `node src/cli/compare.ts --ref <dir of %05d.png> --out sheet.jpg [--width 640] [--roi x,y,w,h] 90:120:4`
 * Each row holds reference | render | amplified difference, and the mean error per frame is printed.
 */
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { prepare, openStage } from "../engine/node.ts";
import { openFilm } from "../film.ts";
import { parseFrames } from "./frames.ts";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ref: { type: "string", default: "ref" },
    out: { type: "string", default: "out/compare.jpg" },
    width: { type: "string", default: "640" },
    roi: { type: "string", default: "0,0,1920,1080" },
    columns: { type: "string", default: "1" },
    diff: { type: "boolean", default: false },
  },
});

prepare();
const frames = parseFrames(positionals);
const [rx, ry, rw, rh] = values.roi.split(",").map(Number);
const w = Number(values.width);
const h = Math.round((w * rh) / rw);
const panels = values.diff ? 3 : 2;
const columns = Number(values.columns);
const rows = Math.ceil(frames.length / columns);
const sheet = createCanvas(columns * (panels * w + 6), rows * (h + 4));
const ctx = sheet.getContext("2d");
ctx.fillStyle = "#c22";
ctx.fillRect(0, 0, sheet.width, sheet.height);
const { canvas, stage } = openStage();
const drawFrame = await openFilm(frames);

for (const [i, frame] of frames.entries()) {
  const x = (i % columns) * (panels * w + 6);
  const y = Math.floor(i / columns) * (h + 4);
  const reference = await loadImage(`${values.ref}/${String(frame).padStart(5, "0")}.png`);
  drawFrame(stage, frame);
  ctx.drawImage(reference, rx, ry, rw, rh, x, y, w, h);
  ctx.drawImage(canvas, rx, ry, rw, rh, x + w, y, w, h);
  const a = ctx.getImageData(x, y, w, h);
  const b = ctx.getImageData(x + w, y, w, h);
  let total = 0;
  for (let p = 0; p < a.data.length; p += 4) {
    let sum = 0;
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a.data[p + c] - b.data[p + c]);
      sum += d;
      a.data[p + c] = Math.min(255, d * 2);
    }
    total += sum / 3;
  }
  if (values.diff) ctx.putImageData(a, x + 2 * w, y);
  ctx.fillStyle = "#c22";
  ctx.fillRect(x, y, 46, 16);
  ctx.fillStyle = "#fff";
  ctx.font = "13px sans-serif";
  ctx.fillText(String(frame), x + 3, y + 13);
  console.log(`${frame}  mean error ${(total / (w * h)).toFixed(2)}`);
}
writeFileSync(values.out, await sheet.encode("jpeg", 88));
