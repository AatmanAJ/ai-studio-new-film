import { mixColor } from "./color.ts";
import { clamp } from "./ease.ts";
import { localScale, SCREEN, toScreen, type Plane, type Vec2 } from "./geometry.ts";
import { addLight, addShade, blurPicture, type Defocus } from "./light.ts";
import { rect, type Path } from "./path.ts";
import { withSurface, type Context } from "./surface.ts";
import { textPath, type TextStyle } from "./type.ts";

export const WIDTH = 1920;
export const HEIGHT = 1080;

/** Twelve o'clock, as an angle from the right. */
const TOP = -Math.PI / 2;

export type Stops = ReadonlyArray<readonly [offset: number, color: string]>;

/** What a shape is filled with. Positions are in the coordinates of the plane it is drawn on. */
export type Paint =
  | string
  | { readonly from: Vec2; readonly to: Vec2; readonly stops: Stops }
  | { readonly center: Vec2; readonly radius: number; readonly stops: Stops }
  /** Runs clockwise around `center`, from `angle` (radians, 0 is to the right). Its colours are `#rrggbb`. */
  | { readonly center: Vec2; readonly angle: number; readonly stops: Stops };

export interface LayerStyle {
  readonly alpha?: number;
  /** Gaussian blur, in film pixels (one sigma). */
  readonly blur?: number;
  readonly mode?: GlobalCompositeOperation;
}

export interface GlowStyle {
  /** How far the light spreads, in film pixels (one sigma). */
  readonly spread: number;
  readonly gain?: number;
  readonly mode?: GlobalCompositeOperation;
  /** The light lies over the picture like fog and dims what is behind it, instead of only adding to it. */
  readonly covers?: boolean;
  /** Paints a picture as large as the film whose colours the light takes on, as if it fell through coloured glass. */
  readonly tint?: (stage: Stage) => void;
}

/**
 * A thin layer over Canvas 2D. Everything is an outline on a plane, so text, icons and panels can be moved, scaled or
 * tilted in space by the same code. Coordinates are 1920x1080 film pixels whatever the output size.
 */
export class Stage {
  readonly ctx: Context;
  /** Output pixels per film pixel. */
  readonly scale: number;

  constructor(ctx: Context, scale: number) {
    this.ctx = ctx;
    this.scale = scale;
  }

  background(color: string): void {
    this.fill(SCREEN, rect(0, 0, WIDTH, HEIGHT), color);
  }

  fill(plane: Plane, path: Path, paint: Paint, alpha = 1, rule: CanvasFillRule = "nonzero"): void {
    if (alpha <= 0) return;
    this.trace(plane, path);
    if (typeof paint === "object" && "radius" in paint && isSkewed(plane)) return this.fillSkewed(plane, paint, alpha, rule);
    this.ctx.fillStyle = this.style(plane, paint);
    this.faded(alpha, () => this.ctx.fill(rule));
  }

  /** Fills the traced path with a round gradient that is squeezed and slanted like the plane it lies on. */
  private fillSkewed(plane: Plane, paint: Paint, alpha: number, rule: CanvasFillRule): void {
    this.ctx.save();
    this.ctx.transform(plane[0], plane[3], plane[1], plane[4], plane[2], plane[5]);
    this.ctx.fillStyle = this.style(SCREEN, paint);
    this.faded(alpha, () => this.ctx.fill(rule));
    this.ctx.restore();
  }

  /** `width` is measured on the plane. */
  stroke(
    plane: Plane, path: Path, width: number, paint: Paint, alpha = 1, cap: CanvasLineCap = "butt", join: CanvasLineJoin = "round",
  ): void {
    if (alpha <= 0) return;
    this.trace(plane, path);
    this.ctx.strokeStyle = this.style(plane, paint);
    this.ctx.lineWidth = width * localScale(plane, firstPoint(path));
    this.ctx.lineCap = cap;
    this.ctx.lineJoin = join;
    this.faded(alpha, () => this.ctx.stroke());
  }

  /** One line of text with its baseline at `y`. */
  text(plane: Plane, text: string, x: number, y: number, style: TextStyle, paint: Paint, alpha = 1): void {
    if (alpha > 0) this.fill(plane, textPath(text, x, y, style), paint, alpha);
  }

  /** A finished picture in a rectangle of a plane without perspective. */
  image(plane: Plane, picture: CanvasImageSource, x: number, y: number, width: number, height: number, alpha = 1): void {
    this.ctx.save();
    this.ctx.transform(plane[0], plane[3], plane[1], plane[4], plane[2], plane[5]);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";
    this.faded(alpha, () => this.ctx.drawImage(picture, x, y, width, height));
    this.ctx.restore();
  }

  /** Runs `draw` at a fraction of the current opacity. Overlapping shapes show through each other; see `layer`. */
  faded(alpha: number, draw: () => void): void {
    if (alpha <= 0) return;
    const before = this.ctx.globalAlpha;
    this.ctx.globalAlpha = before * clamp(alpha);
    draw();
    this.ctx.globalAlpha = before;
  }

  /** Everything `draw` paints is cut to the path. */
  clipped(plane: Plane, path: Path, draw: () => void): void {
    this.ctx.save();
    this.trace(plane, path);
    this.ctx.clip();
    draw();
    this.ctx.restore();
  }

  /** What `draw` paints keeps only as much opacity as `mask` has at each point. */
  masked(plane: Plane, mask: Exclude<Paint, string>, draw: (stage: Stage) => void): void {
    const { width, height } = this.ctx.canvas;
    withSurface(width, height, (ctx) => {
      const sheet = this.sheet(ctx);
      draw(sheet);
      ctx.globalCompositeOperation = "destination-in";
      ctx.globalAlpha = 1;
      ctx.fillStyle = sheet.style(plane, mask);
      ctx.fillRect(-width, -height, 3 * width, 3 * height);
      this.lay(ctx);
    });
  }

  /** Paints on a sheet of its own, then lays that down as one picture: faded, blurred or blended as a whole. */
  layer({ alpha = 1, blur = 0, mode = "source-over" }: LayerStyle, draw: (stage: Stage) => void): void {
    if (alpha <= 0) return;
    if (alpha >= 1 && blur <= 0 && mode === "source-over") return draw(this);
    const { width, height } = this.ctx.canvas;
    withSurface(width, height, (ctx) => {
      draw(this.sheet(ctx));
      this.lay(ctx, { alpha, blur, mode });
    });
  }

  /** What `draw` paints becomes light: blurred without banding and added to the picture. */
  glow({ spread, gain = 1, mode = "lighter", covers = false, tint }: GlowStyle, draw: (stage: Stage) => void): void {
    if (gain <= 0) return;
    const { width, height } = this.ctx.canvas;
    const sigma = spread * this.scale;
    const paint = (ctx: Context, shrink: number): void => {
      const scale = this.scale / shrink;
      ctx.scale(scale, scale);
      draw(new Stage(ctx, scale));
    };
    if (covers) addShade(this.ctx, width, height, sigma, gain, paint);
    addLight(this.ctx, width, height, { sigma, gain, mode, tint: tint && ((ctx) => tint(this.sheet(ctx))) }, paint);
  }

  /** Puts everything painted so far out of focus. `spread` is one sigma of the blur, in film pixels. */
  defocus(spread: number, how?: Defocus): void {
    const { width, height } = this.ctx.canvas;
    if (spread > 0) blurPicture(this.ctx, width, height, spread * this.scale, how);
  }

  /** A stage on another canvas that puts everything in the same place as this one. */
  private sheet(ctx: Context): Stage {
    ctx.setTransform(this.ctx.getTransform());
    return new Stage(ctx, this.scale);
  }

  /** Lays a sheet of the same size over the picture. */
  private lay(sheet: Context, { alpha = 1, blur = 0, mode = "source-over" }: LayerStyle = {}): void {
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.globalAlpha *= clamp(alpha);
    this.ctx.globalCompositeOperation = mode;
    if (blur > 0) this.ctx.filter = `blur(${blur * this.scale}px)`;
    this.ctx.drawImage(sheet.canvas, 0, 0);
    this.ctx.restore();
  }

  private style(plane: Plane, paint: Paint): string | CanvasGradient {
    if (typeof paint === "string") return paint;
    const gradient = this.gradient(plane, paint);
    const stops = "angle" in paint ? fromTop(paint.stops, paint.angle) : paint.stops;
    for (const [offset, color] of stops) gradient.addColorStop(clamp(offset), color);
    return gradient;
  }

  private gradient(plane: Plane, paint: Exclude<Paint, string>): CanvasGradient {
    if ("from" in paint) return this.ctx.createLinearGradient(...toScreen(plane, ...paint.from), ...toScreen(plane, ...paint.to));
    const center = toScreen(plane, ...paint.center);
    // Node's canvas starts at the top whatever it is told, so a browser is told the same and the stops do the turning.
    if ("angle" in paint) return this.ctx.createConicGradient(TOP, ...center);
    return this.ctx.createRadialGradient(...center, 0, ...center, paint.radius * localScale(plane, paint.center));
  }

  private trace(plane: Plane, path: Path): void {
    const { ctx } = this;
    const at = (x: number, y: number): Vec2 => toScreen(plane, x, y);
    ctx.beginPath();
    for (const c of path) {
      switch (c[0]) {
        case "M": ctx.moveTo(...at(c[1], c[2])); break;
        case "L": ctx.lineTo(...at(c[1], c[2])); break;
        case "Q": ctx.quadraticCurveTo(...at(c[1], c[2]), ...at(c[3], c[4])); break;
        case "C": ctx.bezierCurveTo(...at(c[1], c[2]), ...at(c[3], c[4]), ...at(c[5], c[6])); break;
        case "Z": ctx.closePath(); break;
      }
    }
  }
}

/** Whether a plane without perspective turns circles into ellipses. */
const isSkewed = ([a, b, , c, d, , g, h]: Plane): boolean => {
  const slack = 1e-3 * (Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d));
  return g === 0 && h === 0 && (Math.abs(a - d) > slack || Math.abs(b + c) > slack);
};

const firstPoint = (path: Path): Vec2 => {
  const [start] = path;
  return start && start[0] !== "Z" ? [start[1], start[2]] : [0, 0];
};

/** The stops of a conic gradient that starts at `angle`, counted from twelve o'clock instead. */
function fromTop(stops: Stops, angle: number): Stops {
  const turns = (angle - TOP) / (2 * Math.PI);
  const shift = turns - Math.floor(turns);
  const moved = stops.map(([offset, color]) => [offset + shift, color] as const);
  const seam = colorAt(stops, 1 - shift);
  return [
    [0, seam],
    ...moved.filter(([offset]) => offset >= 1).map(([offset, color]) => [offset - 1, color] as const),
    ...moved.filter(([offset]) => offset < 1),
    [1, seam],
  ];
}

/** The colour of a gradient at one offset. */
function colorAt(stops: Stops, offset: number): string {
  const next = Math.max(1, stops.findIndex(([at]) => at >= offset));
  const [[from, a], [to, b]] = [stops[next - 1], stops[next]];
  return mixColor(a, b, (offset - from) / (to - from));
}
