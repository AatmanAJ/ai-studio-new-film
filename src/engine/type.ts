import opentype from "opentype.js";
import type { Command, Path } from "./path.ts";
import { mapped } from "./path.ts";

export const FONT_FILES = {
  sans: "GoogleSans-Regular.ttf",
  sansMedium: "GoogleSans-Medium.ttf",
  uiLight: "Inter-Light.ttf",
  ui: "Inter-Regular.ttf",
  uiMedium: "Inter-Medium.ttf",
  uiSemiBold: "Inter-SemiBold.ttf",
  uiBold: "Inter-Bold.ttf",
} as const;

export type FontName = keyof typeof FONT_FILES;

/** "Google" as Google Sans draws its logotype, stored in the font as one private character. */
export const GOOGLE = "\uE000";

export interface TextStyle {
  readonly font?: FontName;
  readonly size: number;
  /** Extra space per character, in em. */
  readonly tracking?: number;
  readonly align?: "left" | "center" | "right";
}

const fonts = new Map<FontName, opentype.Font>();
const outlines = new Map<string, Path>();

export function registerFont(name: FontName, file: ArrayBuffer): void {
  fonts.set(name, opentype.parse(file));
}

function face(name: FontName): opentype.Font {
  const font = fonts.get(name);
  if (!font) throw new Error(`font "${name}" is not registered`);
  return font;
}

/** A character's outline in em units, y down. */
function outline(name: FontName, char: string): Path {
  const key = name + char;
  const cached = outlines.get(key);
  if (cached) return cached;
  const path = face(name).charToGlyph(char).getPath(0, 0, 1).commands.map((c): Command => {
    switch (c.type) {
      case "M": case "L": return [c.type, c.x, c.y];
      case "Q": return ["Q", c.x1, c.y1, c.x, c.y];
      case "C": return ["C", c.x1, c.y1, c.x2, c.y2, c.x, c.y];
      default: return ["Z"];
    }
  });
  outlines.set(key, path);
  return path;
}

/** Where each character starts, then where the line ends, in em. */
export function advances(name: FontName, text: string, tracking = 0): number[] {
  const font = face(name);
  const glyphs = Array.from(text, (char) => font.charToGlyph(char));
  const pens = [0];
  glyphs.forEach((glyph, i) => {
    const next = glyphs[i + 1];
    const kern = next ? font.getKerningValue(glyph, next) : 0;
    const gap = next ? tracking : 0;
    pens.push(pens[i] + ((glyph.advanceWidth ?? 0) + kern) / font.unitsPerEm + gap);
  });
  return pens;
}

/** Width of a line, in the units of its size. */
export const measure = (text: string, { font = "ui", size, tracking }: TextStyle): number =>
  advances(font, text, tracking).at(-1)! * size;

/** One line of text as a single outline, its baseline at `y`. */
export function textPath(text: string, x: number, y: number, style: TextStyle): Path {
  const { font = "ui", size, tracking, align = "left" } = style;
  const pens = advances(font, text, tracking);
  const width = pens[pens.length - 1] * size;
  const left = align === "left" ? x : align === "center" ? x - width / 2 : x - width;
  return Array.from(text).flatMap((char, i) =>
    mapped(outline(font, char), (gx, gy) => [left + (pens[i] + gx) * size, y + gy * size]));
}
