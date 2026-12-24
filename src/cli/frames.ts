/** Expands arguments such as `12 100:130 200:260:4` into frame numbers (ranges exclude the end). */
export function parseFrames(args: readonly string[]): number[] {
  return args.flatMap((arg) => {
    const [from, to, step = 1] = arg.split(":").map(Number);
    if (to === undefined) return [from];
    return Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
  });
}
