/** Node-only plumbing: Skia-backed canvases and fonts from disk. */
import { readFileSync } from "node:fs";
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { HEIGHT, Stage, WIDTH } from "./stage.ts";
import { registerSurfaces, type Context } from "./surface.ts";
import { FONT_FILES, registerFont, type FontName } from "./type.ts";

const contextOf = (canvas: Canvas): Context => canvas.getContext("2d") as unknown as Context;

/** Loads what drawing needs. Call once before painting. */
export function prepare(): void {
  registerSurfaces((width, height) => contextOf(createCanvas(width, height)));
  for (const [name, file] of Object.entries(FONT_FILES)) {
    const bytes = readFileSync(new URL(`../../assets/fonts/${file}`, import.meta.url));
    registerFont(name as FontName, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer);
  }
}

/** A stage in film coordinates (1920x1080), rasterised at `scale`. */
export function openStage(scale = 1): { canvas: Canvas; stage: Stage } {
  const canvas = createCanvas(Math.round(WIDTH * scale), Math.round(HEIGHT * scale));
  const ctx = contextOf(canvas);
  ctx.scale(scale, scale);
  return { canvas, stage: new Stage(ctx, scale) };
}
