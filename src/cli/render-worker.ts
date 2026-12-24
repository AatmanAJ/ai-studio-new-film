/** Paints the frame numbers it is sent and hands back raw RGBA pixels. */
import { parentPort, workerData } from "node:worker_threads";
import { prepare, openStage } from "../engine/node.ts";
import { openFilm } from "../film.ts";

export interface Painted {
  readonly frame: number;
  readonly pixels: Uint8Array;
}

prepare();
const { canvas, stage } = openStage((workerData as { scale: number }).scale);
const drawFrame = await openFilm();

parentPort!.on("message", (frame: number) => {
  drawFrame(stage, frame);
  const pixels = Uint8Array.from(canvas.data());
  parentPort!.postMessage({ frame, pixels } satisfies Painted, [pixels.buffer]);
});
