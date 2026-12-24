/** The cells of the spreadsheet: lettered columns, numbered rows and nine expenses under an amber heading. */
import type { Plane } from "../../engine/geometry.ts";
import { line, rect } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import type { TextStyle } from "../../engine/type.ts";
import { BLACK } from "../../palette.ts";

/** The first column's left edge, the first row's top edge, and the size of a cell. */
const LEFT = 62;
const TOP = 396.2;
const COLUMN = 159.08;
const ROW = 33.2;
/** Where the row of column letters begins. */
const HEAD = 363.6;

/** The left edge of the page. */
const EDGE = -1.6;

const COLUMN_NAMES = "ABCDEFGHIJKL";
const HEADINGS = ["Date", "Merchant", "Amount", "Currency", "Category", "Description"] as const;

/** One column of the table for each part of an entry. */
type Entry = readonly [date: string, merchant: string, amount: string, currency: string, category: string, description: string];

const ENTRIES: readonly Entry[] = [
  ["23/04/2026", "Netto", "345", "DKK", "Food", "Flat white coffee"],
  ["12/04/2026", "NYAHAVENSHA", "83", "DKK", "Transport", "Cab"],
  ["23/03/2026", "Joe & The Juice", "1250", "DKK", "Home Goods", "Chair"],
  ["20/03/2026", "Letz Sushi", "72", "DKK", "Personal Care", "Facewash"],
  ["19/03/2026", "Plantorama", "728", "DKK", "Electronics", "Hairdryer"],
  ["17/03/2026", "Bilka", "135", "DKK", "Food", "Pizza"],
  ["13/03/2026", "Fisketorvet", "200", "DKK", "Groceries", "Fruits"],
  ["11/03/2026", "Magasin", "680", "DKK", "Clothing", "Shorts and jeans"],
  ["06/03/2026", "Krydstogtet", "450", "DKK", "Entertainment", "Movie"],
];

const AMBER = "#fdcd6f";
const LINES = { cell: "#e6e6e6", head: "#c9c9c9", amber: "#dcae3e", corner: "#bababa" } as const;
const INK = { head: BLACK, cell: "#565656" } as const;

const TEXT: TextStyle = { font: "sans", size: 20.42 };
const CENTER: TextStyle = { ...TEXT, align: "center" };

/** The film uses an older cut of Google Sans that spaces some text differently: capitals, figures and a few words. In em. */
const CAPITALS = 0.02;
const FIGURES = 0.013;
const WORDS: Readonly<Record<string, number>> = {
  Date: 0.015, Merchant: -0.012, Bilka: 0.012, Fruits: 0.014, "Joe & The Juice": -0.006, "Home Goods": -0.01, "Personal Care": -0.005,
};
/** In that cut a one also stands closer to its neighbours, so these days end further to the right. In units of the window. */
const DAY_SHIFT: Readonly<Record<string, number>> = { 11: 1.6, 12: 0.7, 13: 0.5, 17: 2.3, 19: 0.8 };
/** A four stands further from the slash after it, which moves all that comes before to the left. */
const APRIL_SHIFT = -1.1;

const spaced = (text: string): TextStyle => ({ ...TEXT, tracking: WORDS[text] ?? (/[a-z]/.test(text) ? 0 : /\d/.test(text) ? FIGURES : CAPITALS) });

const columnAt = (i: number): number => LEFT + i * COLUMN;
const rowAt = (i: number): number => TOP + i * ROW;
/** The baseline of the text in row `i`. The text was laid out on slightly narrower rows than the lines. */
const baseline = (i: number): number => 420.6 + i * 33.13;

export function drawGrid(stage: Stage, plane: Plane, width: number, height: number): void {
  drawLines(stage, plane, width, height);
  drawNames(stage, plane, height);
  HEADINGS.forEach((name, i) => stage.text(plane, name, columnAt(i) + (i < 5 ? 10.1 : 9.1), baseline(0), spaced(name), INK.head));
  ENTRIES.forEach((entry, i) => drawEntry(stage, plane, entry, i + 1));
}

function drawLines(stage: Stage, plane: Plane, width: number, height: number): void {
  const rule = (x0: number, y0: number, x1: number, y1: number, color: string, weight = 1.6): void =>
    stage.stroke(plane, line([x0, y0], [x1, y1]), weight, color);

  for (let y = rowAt(1); y < height; y += ROW) {
    rule(LEFT, y, width, y, LINES.cell);
    rule(EDGE, y, LEFT, y, LINES.head);
  }
  for (let x = columnAt(1); x < width; x += COLUMN) {
    rule(x, TOP, x, height, LINES.cell);
    rule(x, HEAD, x, TOP, LINES.head);
  }
  rule(EDGE, HEAD, width, HEAD, "#dedede");
  rule(LEFT, TOP, width, TOP, LINES.head);
  rule(LEFT, TOP, LEFT, height, LINES.head);

  const table = HEADINGS.length * COLUMN;
  stage.fill(plane, rect(LEFT, TOP, table, ROW), AMBER);
  for (let i = 1; i <= HEADINGS.length; i++) rule(columnAt(i), TOP, columnAt(i), rowAt(1), LINES.amber);
  rule(LEFT, rowAt(1), LEFT + table, rowAt(1), LINES.amber);

  // The corner above the row numbers stands out with a heavier edge.
  stage.fill(plane, rect(EDGE, HEAD, LEFT - EDGE, TOP - HEAD), "#f8f8fb");
  rule(EDGE, TOP - 1.2, LEFT, TOP - 1.2, LINES.corner, 3.6);
  rule(LEFT - 0.6, HEAD, LEFT - 0.6, TOP, LINES.corner, 3.6);
}

function drawNames(stage: Stage, plane: Plane, height: number): void {
  Array.from(COLUMN_NAMES).forEach((name, i) =>
    stage.text(plane, name, columnAt(i + 0.5), 387, { ...CENTER, size: 19.3 }, INK.head));
  for (let i = 0; rowAt(i) < height; i++)
    stage.text(plane, String(i + 1), LEFT / 2 - 0.8, rowAt(i) + 23.7, { ...CENTER, size: 19.1 }, INK.head);
}

function drawEntry(stage: Stage, plane: Plane, entry: Entry, row: number): void {
  const [date, merchant, amount, currency, category, description] = entry;
  const y = baseline(row);
  const write = (text: string, x: number, align: TextStyle["align"] = "left", drop = 0): void =>
    stage.text(plane, text, x, y + drop, { ...spaced(text), align }, INK.cell);
  drawDate(stage, plane, date, columnAt(1) - 4.1, y);
  write(merchant, columnAt(1) + 9.8);
  write(amount, columnAt(3) - 4.7, "right");
  write(currency, columnAt(3) + 11.5);
  write(category, columnAt(4) + 11.5);
  // The last column was typed by hand: from the fourth row on it sits a little higher and to the left.
  const loose = row > 2;
  write(description, columnAt(5) + (loose ? 7.6 : 11.3), "left", loose ? -3.6 : 0.2);
}

/** A date that ends at `right`. Its slashes lean more and stand further apart than the typeface's own. */
function drawDate(stage: Stage, plane: Plane, date: string, right: number, y: number): void {
  const [day, month, year] = date.split("/");
  const shift = month === "04" ? APRIL_SHIFT : 0;
  const parts = [[day, right - 89.8 + shift + (DAY_SHIFT[day] ?? 0)], [month, right - 56], [year, right]] as const;
  for (const [figures, end] of parts) stage.text(plane, figures, end, y, { ...spaced(figures), align: "right" }, INK.cell);
  for (const x of [right - 85 + shift, right - 51.4]) stage.stroke(plane, line([x - 3, y], [x + 3, y - 15.2]), 1.6, INK.cell);
}
