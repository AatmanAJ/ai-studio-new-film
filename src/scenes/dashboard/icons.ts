/** The spreadsheet's icons that are drawn as they were in the older Material Icons set (Apache 2.0), in a box of 24. */
import { within, type Plane } from "../../engine/geometry.ts";
import { parsePath, type Path } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import { drawSymbol, type SymbolName } from "../../parts/symbols.ts";

const BOX = 24;

const OLD_ICONS = {
  oldHistory: "M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8z",
  oldUndo: "M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z",
  oldRedo: "M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z",
  paintRoller: "M18 4V3c0-.55-.45-1-1-1H5c-.55 0-1 .45-1 1v4c0 .55.45 1 1 1h12c.55 0 1-.45 1-1V6h1v4H9v11c0 .55.45 1 1 1h2c.55 0 1-.45 1-1v-9h8V4h-3zm-2 2H6V4h10v2z",
  strikethrough: "M7.24 8.75c-.26-.48-.39-1.03-.39-1.67 0-.61.13-1.16.4-1.67.26-.5.63-.93 1.11-1.29.48-.35 1.05-.63 1.7-.83.66-.19 1.39-.29 2.18-.29.81 0 1.54.11 2.21.34.66.22 1.23.54 1.69.94.47.4.83.88 1.08 1.43s.38 1.15.38 1.81h-3.01c0-.31-.05-.59-.15-.85-.09-.27-.24-.49-.44-.68-.2-.19-.45-.33-.75-.44-.3-.1-.66-.16-1.06-.16-.39 0-.74.04-1.03.13s-.53.21-.72.36c-.19.16-.34.34-.44.55-.1.21-.15.43-.15.66 0 .48.25.88.74 1.21.38.25.77.48 1.41.7H7.39c-.05-.08-.11-.17-.15-.25zM21 12v-2H3v2h9.62c.18.07.4.14.55.2.37.17.66.34.87.51s.35.36.43.57c.07.2.11.43.11.69 0 .23-.05.45-.14.66-.09.2-.23.38-.42.53-.19.15-.42.26-.71.35-.29.08-.63.13-1.01.13-.43 0-.83-.04-1.18-.13s-.66-.23-.91-.42c-.25-.19-.45-.44-.59-.75s-.25-.76-.25-1.21H6.4c0 .55.08 1.13.24 1.58s.37.85.65 1.21c.28.35.6.66.98.92.37.26.78.48 1.22.65.44.17.9.3 1.38.39.48.08.96.13 1.44.13.8 0 1.53-.09 2.18-.28s1.21-.45 1.67-.79c.46-.34.82-.77 1.07-1.27s.38-1.07.38-1.71c0-.6-.1-1.14-.31-1.61-.05-.11-.11-.23-.17-.33H21V12z",
  textDirection: "M9 4v4c-1.1 0-2-.9-2-2s.9-2 2-2m8-2H9C6.79 2 5 3.79 5 6s1.79 4 4 4v5h2V4h2v11h2V4h2V2zm0 12v3H5v2h12v3l4-4-4-4z",
  alignBottom: "M16 13h-3V3h-2v10H8l4 4 4-4zM4 19v2h16v-2H4z",
  wrapText: "M4 19h6v-2H4v2zM20 5H4v2h16V5zm-3 6H4v2h13.25c1.1 0 2 .9 2 2s-.9 2-2 2H15v-2l-3 3 3 3v-2h2c2.21 0 4-1.79 4-4s-1.79-4-4-4z",
  /** Not from the set, but as the browser draws them: a round arrow, and the two sliders that open a page's settings. */
  reload: "M22.55 16.59A11.5 11.5 0 1 1 21.53 5.57L25.48 4.96L23.8 11.5L17.05 9.6L19.3 7.08A8.8 8.8 0 1 0 20.07 15.51Z",
  siteSettings: "M4.5 7.1H7.9V4.7H9.6V11.1H7.9V8.8H4.5ZM11.3 7.1H19.5V8.8H11.3ZM4.5 15.2H12.7V16.9H4.5ZM14.4 12.9H16.1V15.2H19.5V16.9H16.1V19.3H14.4Z",
} as const;

const outlines = new Map<string, Path>();

/** An icon in the middle of its place; `size` is that of its whole box. */
export interface Icon {
  readonly name: SymbolName | keyof typeof OLD_ICONS;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly alpha?: number;
}

export function drawIcon(stage: Stage, plane: Plane, { name, x, y, size, alpha }: Icon, color: string): void {
  if (!isOld(name)) return drawSymbol(stage, plane, name, x, y, size, color, alpha);
  const outline = outlines.get(name) ?? parsePath(OLD_ICONS[name]);
  outlines.set(name, outline);
  stage.fill(within(plane, x - size / 2, y - size / 2, size / BOX), outline, color, alpha);
}

const isOld = (name: Icon["name"]): name is keyof typeof OLD_ICONS => name in OLD_ICONS;
