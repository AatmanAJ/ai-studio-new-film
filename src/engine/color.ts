const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `#rrggbb` from channels in 0..255. */
export const rgb = (...parts: readonly number[]): string =>
  `#${parts.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** Straight blend of two `#rrggbb` colours. */
export function mixColor(a: string, b: string, t: number): string {
  const [from, to] = [channels(a), channels(b)];
  return rgb(...from.map((v, i) => v + (to[i] - v) * t));
}

/** The colour with an alpha channel, for gradients that fade to nothing. */
export const withAlpha = (hex: string, alpha: number): string => {
  const [r, g, b] = channels(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Linear sRGB to linear Display P3. */
const SRGB_TO_P3 = [
  [0.82246, 0.17754, 0],
  [0.03319, 0.96681, 0],
  [0.01708, 0.0724, 0.91052],
];
const toLinear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toEncoded = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/**
 * The numbers a Display P3 file holds for an sRGB colour. Shown as if they were sRGB they look a little washed out.
 * Takes `#rrggbb` or what `withAlpha` returns, and answers in the same form.
 */
export function asDisplayP3(color: string): string {
  const rgba = /^rgba\((\d+), (\d+), (\d+), (.+)\)$/.exec(color);
  const linear = (rgba ? rgba.slice(1, 4).map(Number) : channels(color)).map((v) => toLinear(v / 255));
  const p3 = SRGB_TO_P3.map((row) => Math.round(255 * toEncoded(row.reduce((sum, k, i) => sum + k * linear[i], 0))));
  if (rgba) return `rgba(${p3.join(", ")}, ${rgba[4]})`;
  return rgb(...p3);
}
