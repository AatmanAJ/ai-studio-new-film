/**
 * Renders the picture: `npm run render [-- --from 0 --to 2041 --scale 2 --workers 8 --out out/picture.mp4]`
 *
 * Workers paint frames in any order; the main thread puts them back in order and feeds one encoder.
 * Frames depend on nothing but their number, so the worker count never changes a pixel.
 */
import { once } from "node:events";
import { mkdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { Worker } from "node:worker_threads";
import { HEIGHT, WIDTH } from "../engine/stage.ts";
import { FRAMES } from "../film.ts";
import { countFrames, openEncoder } from "./ffmpeg.ts";
import type { Painted } from "./render-worker.ts";

const { values } = parseArgs({
  options: {
    from: { type: "string", default: "0" },
    to: { type: "string", default: String(FRAMES) },
    scale: { type: "string", default: "2" },
    workers: { type: "string", default: String(Math.max(1, availableParallelism() - 1)) },
    out: { type: "string", default: "out/picture.mp4" },
  },
});
const from = Number(values.from);
const to = Number(values.to);
const scale = Number(values.scale);

/** Frames a worker may run ahead of the encoder; bounds memory at 33 MB a frame in 4K. */
const LOOKAHEAD = 48;

mkdirSync(dirname(values.out), { recursive: true });
const encoder = openEncoder(values.out, Math.round(WIDTH * scale), Math.round(HEIGHT * scale));
const painted = new Map<number, Uint8Array>();
const idle: Worker[] = [];
let next = from;
let written = from;

const workers = Array.from({ length: Number(values.workers) }, () => {
  const worker = new Worker(new URL("./render-worker.ts", import.meta.url), { workerData: { scale } });
  worker.on("message", (message: Painted) => {
    painted.set(message.frame, message.pixels);
    idle.push(worker);
    assign();
    void drain();
  });
  worker.on("error", (error) => {
    console.error(error);
    process.exit(1);
  });
  return worker;
});
idle.push(...workers);

function assign(): void {
  while (idle.length > 0 && next < to && next < written + LOOKAHEAD) idle.pop()!.postMessage(next++);
}

let draining = false;
async function drain(): Promise<void> {
  if (draining) return;
  draining = true;
  for (let pixels = painted.get(written); pixels; pixels = painted.get(written)) {
    painted.delete(written);
    if (!encoder.stdin.write(pixels)) await once(encoder.stdin, "drain");
    written++;
    if ((written - from) % 100 === 0) console.log(`${written - from}/${to - from} frames`);
    assign();
  }
  draining = false;
  if (written === to) encoder.stdin.end();
}

const started = performance.now();
assign();
await encoder.finished;
await Promise.all(workers.map((worker) => worker.terminate()));

const count = countFrames(values.out);
if (count !== to - from) throw new Error(`${values.out} holds ${count} frames, expected ${to - from}`);
console.log(`${values.out}: ${count} frames in ${((performance.now() - started) / 1000).toFixed(1)} s`);
