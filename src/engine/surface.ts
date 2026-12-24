/** Off-screen canvases. Node and the browser make them differently, so each registers its own way to. */
export type Context = CanvasRenderingContext2D;

type Factory = (width: number, height: number) => Context;

let factory: Factory | undefined;
export const registerSurfaces = (make: Factory): void => void (factory = make);

/** A canvas to keep, for a picture that is made once and shown many times. */
export function lastingSurface(width: number, height: number): Context {
  if (!factory) throw new Error("no surface factory is registered");
  return factory(width, height);
}

const spare = new Map<string, Context[]>();

/** Lends `use` a clear canvas of the given size, and takes it back afterwards. */
export function withSurface<T>(width: number, height: number, use: (ctx: Context) => T): T {
  if (!factory) throw new Error("no surface factory is registered");
  const key = `${width}x${height}`;
  const pool = spare.get(key) ?? [];
  spare.set(key, pool);
  const ctx = pool.pop() ?? factory(width, height);
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  try {
    return use(ctx);
  } finally {
    ctx.restore();
    pool.push(ctx);
  }
}
