/**
 * Light: the soft coloured glow that nearly every shot is made of.
 *
 * A canvas has 256 levels per channel. A dark glow that fades over half the screen only uses about 40 of them, and
 * each step shows as a band. So a glow is drawn small, blurred in floating point, and added to the picture with a dither
 * that turns the steps into noise too fine to see.
 */
import type { Context } from "./surface.ts";
import { withSurface } from "./surface.ts";

/** Pixels of blur (one sigma) kept in the small copy. More is slower, fewer shows the grid. */
const WORKING_SIGMA = 4;
/** Kernel reach, in sigmas. */
const REACH = 3.2;

export interface Glow {
  /** Standard deviation of the blur, in output pixels. */
  readonly sigma: number;
  readonly gain: number;
  readonly mode: GlobalCompositeOperation;
  /** Paints a picture of the full size whose colours the light takes on. */
  readonly tint?: (ctx: Context) => void;
}

/** Paints on a black canvas at `1 / shrink` of the size. */
type Draw = (ctx: Context, shrink: number) => void;

/** Paints `draw` into `target` as light. */
export function addLight(target: Context, width: number, height: number, { sigma, gain, mode, tint }: Glow, draw: Draw): void {
  const light = soften(width, height, sigma, draw);
  layDown(target, width, height, light, gain, mode, { tint });
}

/** Darkens `target` wherever `draw` paints, as if a blurred black copy of it lay on top; `gain` copies of it. */
export function addShade(target: Context, width: number, height: number, sigma: number, gain: number, draw: Draw): void {
  const cover = soften(width, height, sigma, (ctx, shrink) => {
    const { width: w, height: h } = ctx.canvas;
    withSurface(w, h, (sheet) => {
      sheet.setTransform(ctx.getTransform());
      draw(sheet, shrink);
      sheet.setTransform(1, 0, 0, 1, 0, 0);
      sheet.globalCompositeOperation = "source-in";
      sheet.fillStyle = "#fff";
      sheet.fillRect(0, 0, w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(sheet.canvas, 0, 0);
    });
  });
  layDown(target, width, height, cover, 1, "source-over", {
    change: ({ data }) => {
      for (let p = 0; p < data.length; p += 4) {
        data[p + 3] = 255 * (1 - through(data[p] / 255, gain));
        data[p] = data[p + 1] = data[p + 2] = 0;
      }
    },
  });
}

/** What is left of the light behind `copies` sheets that each stop `cover` of it. */
function through(cover: number, copies: number): number {
  let rest = 1;
  for (let left = copies; left > 0; left--) rest *= 1 - cover * Math.min(1, left);
  return rest;
}

/** A small, blurred copy of a picture in floats. The margin holds what lies just outside the frame. */
interface Soft {
  readonly light: Float32Array;
  readonly width: number;
  readonly height: number;
  readonly shrink: number;
  readonly margin: number;
}

function soften(width: number, height: number, sigma: number, draw: Draw): Soft {
  const shrink = Math.max(1, sigma / WORKING_SIGMA);
  const margin = Math.ceil((REACH * sigma) / shrink) + 1;
  const [w, h] = [Math.ceil(width / shrink) + 2 * margin, Math.ceil(height / shrink) + 2 * margin];
  const light = withSurface(w, h, (ctx) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(margin, margin);
    draw(ctx, shrink);
    return blurred(ctx.getImageData(0, 0, w, h).data, w, h, sigma / shrink);
  });
  return { light, width: w, height: h, shrink, margin };
}

/** Enlarges a soft copy, colours it with `tint`, lets `change` work on the pixels, and lays them over `target`. */
function layDown(
  target: Context, width: number, height: number, soft: Soft, gain: number, mode: GlobalCompositeOperation,
  { tint, change }: { readonly tint?: Glow["tint"]; readonly change?: (image: ImageData) => void },
): void {
  const { light, shrink, margin } = soft;
  const box = litBox(light, soft.width, soft.height, gain);
  if (!box) return;
  const left = Math.max(0, Math.floor((box.left - margin) * shrink));
  const top = Math.max(0, Math.floor((box.top - margin) * shrink));
  const right = Math.min(width, Math.ceil((box.right - margin + 1) * shrink));
  const bottom = Math.min(height, Math.ceil((box.bottom - margin + 1) * shrink));
  if (right <= left || bottom <= top) return;

  withSurface(width, height, (ctx) => {
    const image = ctx.createImageData(right - left, bottom - top);
    const colors = tint && withSurface(width, height, (sheet) => {
      tint(sheet);
      return sheet.getImageData(left, top, right - left, bottom - top).data;
    });
    enlarge(light, soft.width, image, { left, top, shrink, margin, gain }, colors);
    change?.(image);
    ctx.putImageData(image, left, top);
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.globalCompositeOperation = mode;
    target.drawImage(ctx.canvas, left, top, right - left, bottom - top, left, top, right - left, bottom - top);
    target.restore();
  });
}

export interface Defocus {
  /** Mixes light instead of the picture's numbers, as a real lens does: white on black swells, black on white fades. */
  readonly linear?: boolean;
  /** What lies beyond the frame: the picture going on as it ends, or black. */
  readonly beyond?: "edge" | "black";
}

/** Between the picture's numbers and amounts of light, both 0..255. */
const GAMMA = 2.2;
const toLight = Float32Array.from({ length: 256 }, (_, v) => 255 * (v / 255) ** GAMMA);
const asIs = Float32Array.from({ length: 256 }, (_, v) => v);
const toNumber = (light: number): number => 255 * (light / 255) ** (1 / GAMMA);

/** Blurs a finished picture in place, as a lens out of focus would. */
export function blurPicture(
  target: Context, width: number, height: number, sigma: number, { linear = false, beyond = "edge" }: Defocus = {},
): void {
  const shrink = Math.max(1, Math.floor(sigma / WORKING_SIGMA));
  const margin = Math.ceil((REACH * sigma) / shrink) + 1;
  const [w, h] = [Math.ceil(width / shrink) + 2 * margin, Math.ceil(height / shrink) + 2 * margin];
  const values = linear ? toLight : asIs;
  const small = reduced(target.getImageData(0, 0, width, height), w, h, { shrink, margin, values, beyond });
  const soft = blurred(small, w, h, sigma / shrink);
  const image = target.createImageData(width, height);
  enlarge(linear ? soft.map(toNumber) : soft, w, image, { left: 0, top: 0, shrink, margin, gain: 1 });
  // Node's canvas wrongly scales the pixels it is given, so they are put down without a transform.
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.putImageData(image, 0, 0);
  target.restore();
}

interface Reduction {
  readonly shrink: number;
  readonly margin: number;
  /** What each of the 256 levels counts for. */
  readonly values: Float32Array;
  readonly beyond: "edge" | "black";
}

/** A copy whose pixels are the mean of `shrink` by `shrink` blocks, in floats, with a margin all round. */
function reduced(
  { data, width, height }: ImageData, w: number, h: number, { shrink, margin, values, beyond }: Reduction,
): Float32Array {
  const out = new Float32Array(w * h * 4);
  const isOutside = (at: number, size: number): boolean => at < margin || (at - margin) * shrink >= size;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (beyond === "black" && (isOutside(x, width) || isOutside(y, height))) continue;
      const q = (y * w + x) * 4;
      for (let j = 0; j < shrink; j++) {
        const row = Math.min(height - 1, Math.max(0, (y - margin) * shrink + j)) * width;
        for (let i = 0; i < shrink; i++) {
          const p = (row + Math.min(width - 1, Math.max(0, (x - margin) * shrink + i))) * 4;
          for (let c = 0; c < 3; c++) out[q + c] += values[data[p + c]] / shrink ** 2;
        }
      }
    }
  }
  return out;
}

/** Separable Gaussian blur of the RGB channels, in floats. */
function blurred(pixels: ArrayLike<number>, w: number, h: number, sigma: number): Float32Array {
  const reach = Math.ceil(sigma * REACH);
  const kernel = Float32Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  const total = kernel.reduce((sum, v) => sum + v, 0);
  const across = new Float32Array(w * h * 3);
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const [r, g, b] = [pixels[p], pixels[p + 1], pixels[p + 2]];
      if (r + g + b === 0) continue;
      const [first, last] = [Math.max(0, x - reach), Math.min(w - 1, x + reach)];
      for (let i = first; i <= last; i++) {
        const k = kernel[i - x + reach] / total;
        const q = (y * w + i) * 3;
        across[q] += r * k;
        across[q + 1] += g * k;
        across[q + 2] += b * k;
      }
    }
  }
  const stride = w * 3;
  for (let y = 0; y < h; y++) {
    const [first, last] = [Math.max(0, y - reach), Math.min(h - 1, y + reach)];
    for (let i = first; i <= last; i++) {
      const k = kernel[i - y + reach] / total;
      const [from, to] = [y * stride, i * stride];
      for (let c = 0; c < stride; c++) out[to + c] += across[from + c] * k;
    }
  }
  return out;
}

/** The part of the small copy that would show at all. */
function litBox(light: Float32Array, w: number, h: number, gain: number) {
  const least = 0.05 / gain;
  let [left, top, right, bottom] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 3;
      if (light[p] < least && light[p + 1] < least && light[p + 2] < least) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  return right < 0 ? undefined : { left: left - 1, top: top - 1, right: right + 1, bottom: bottom + 1 };
}

interface Placement {
  readonly left: number;
  readonly top: number;
  readonly shrink: number;
  readonly margin: number;
  readonly gain: number;
}

/**
 * Bilinear enlargement, which is smooth enough because the small copy is already blurred, plus the dither. `tint` holds
 * the pixels of a picture of the same size as `image` that colours the light.
 */
function enlarge(
  light: Float32Array, w: number, image: ImageData, { left, top, shrink, margin, gain }: Placement, tint?: Uint8ClampedArray,
): void {
  const { width, height, data } = image;
  const rows = light.length / 3 / w;
  const columns = Array.from({ length: width }, (_, x) => {
    const at = Math.max(0, Math.min(w - 1.001, (left + x + 0.5) / shrink - 0.5 + margin));
    return { cell: Math.floor(at) * 3, blend: at - Math.floor(at) };
  });
  const cells = Int32Array.from(columns, (c) => c.cell);
  const blends = Float32Array.from(columns, (c) => c.blend);
  let q = 0;
  for (let y = 0; y < height; y++) {
    const at = Math.max(0, Math.min(rows - 1.001, (top + y + 0.5) / shrink - 0.5 + margin));
    const row = Math.floor(at);
    const down = at - row;
    const upper = row * w * 3;
    const lower = upper + w * 3;
    for (let x = 0; x < width; x++, q += 4) {
      const [a, b] = [upper + cells[x], lower + cells[x]];
      const right = blends[x];
      const k00 = (1 - right) * (1 - down) * gain;
      const k10 = right * (1 - down) * gain;
      const k01 = (1 - right) * down * gain;
      const k11 = right * down * gain;
      const noise = ditherAt(left + x, top + y);
      for (let c = 0; c < 3; c++) {
        const value = light[a + c] * k00 + light[a + 3 + c] * k10 + light[b + c] * k01 + light[b + 3 + c] * k11;
        // Truncation plus noise in 0..1 rounds up as often as the lost fraction is large.
        data[q + c] = (tint ? (value * tint[q + c]) / 255 : value) + noise - 0.5;
      }
      data[q + 3] = 255;
    }
  }
}

/** Interleaved gradient noise (Jimenez, 2014): even in 0..1 over any few pixels, and the same in every frame. */
function ditherAt(x: number, y: number): number {
  const v = 0.06711056 * x + 0.00583715 * y;
  const w = 52.9829189 * (v - Math.floor(v));
  return w - Math.floor(w);
}
