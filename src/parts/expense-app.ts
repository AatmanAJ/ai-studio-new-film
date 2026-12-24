/**
 * The app that the film's prompt asked for: an expense tracker for a trip to Copenhagen, in cream and brick red. It is
 * drawn as an artboard of 1440 x 900 units, so any camera can look at it.
 */
import { within, type Plane } from "../engine/geometry.ts";
import { circle, line, parsePath, roundedRect, type Path } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import type { TextStyle } from "../engine/type.ts";
import { BLACK, WHITE } from "../palette.ts";
import { drawAppIcon, sheets } from "./app-icons.ts";
import { drawPortrait } from "./portrait.ts";
import { drawSymbol } from "./symbols.ts";

const PAPER = "#f6f4f0";
const CARD = "#fafaf7";
const SAND = "#f4f0e6";
const HAIRLINE = "#e6e3de";
const RULE = "#dfdcd6";
const INK = "#2c2a28";
const GRAY = "#92908d";
const BRICK = "#ad4d32";

/** The artboard, with its rounded corners. */
const BOARD: Path = roundedRect(0, 0, 1440, 900, 25);

/** Cards with a hairline round them. */
const CARD_RADIUS = 43;
const CARDS: ReadonlyArray<readonly [Path, string]> = [
  [roundedRect(75.4, 224, 406.9, 369.2, CARD_RADIUS), SAND],
  [roundedRect(75.4, 622.6, 406.9, 164.4, CARD_RADIUS), CARD],
  [roundedRect(516.2, 135.2, 858.2, 173, CARD_RADIUS), CARD],
  [roundedRect(516.2, 339.3, 858.2, 484.8, CARD_RADIUS), CARD],
];

/** The lines between the rows of the activity table. */
const ROWS = [454.9, 533.2, 626.7, 720.2] as const;
const TABLE = { left: 516.2, right: 1374.4 } as const;

interface Label {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  /** Extra space between the characters, in em. The film uses an older cut of Google Sans with wider capitals and figures. */
  readonly tracking?: number;
  readonly color: string;
  readonly align?: TextStyle["align"];
  readonly font?: TextStyle["font"];
}

/** Where the numbers on the right end. */
const RIGHT = 1346.4;

const LABELS: readonly Label[] = [
  { text: "C", x: 86.3, y: 47.4, size: 26, color: WHITE, align: "center" },
  { text: "KØBENHAVN / EXPENSE TRACKER", x: 126.95, y: 45.35, size: 21.83, tracking: 0.021, color: "#0a0a09" },
  { text: "DASHBOARD", x: 1024.85, y: 43.1, size: 15.11, tracking: 0.0475, color: "#0a0a09" },
  { text: "HISTORY", x: 1171.05, y: 43.4, size: 15.8, tracking: 0.0176, color: "#c2c0bc" },

  { text: "ADD NEW RECEIPT", x: 278.6, y: 393.65, size: 17.43, tracking: 0.022, color: "#0a0a09", align: "center" },
  { text: "DRAG AND DROP IMAGE OR PDF", x: 278.7, y: 425.4, size: 13.55, color: "#a09c94", align: "center" },
  { text: "AUTOMATICALLY SYNCS TO GOOGLE SHEETS", x: 278.6, y: 440.5, size: 12.86, tracking: 0.0317, color: "#a09c94", align: "center" },
  { text: "BROWSE FILES", x: 278.4, y: 517.4, size: 13.5, color: "#f6f4f1", align: "center" },
  { text: "CONNECTED TO GOOGLE SHEETS", x: 197.9, y: 679.65, size: 11.27, color: GRAY },

  { text: "TOTAL MONTHLY EXPENDITURE", x: 545.5, y: 206.2, size: 11.3, color: GRAY },
  { text: "KR.", x: 545.3, y: 248.1, size: 16, color: "#a09e9b" },
  { text: "9,237.00", x: 574.8, y: 247.9, size: 38.5, tracking: 0.0275, color: "#0a0a09", font: "sans" },
  { text: "MONTHLY BUDGET", x: 1076.4, y: 191.5, size: 11.3, color: GRAY },
  { text: "KR. 10,000", x: RIGHT, y: 191.5, size: 11.4, color: INK, align: "right" },
  { text: "92% OF LIMIT REACHED", x: RIGHT + 0.2, y: 259.4, size: 11.37, color: GRAY, align: "right" },

  { text: "RECENT ACTIVITY", x: 545.7, y: 408.8, size: 16.44, tracking: 0.0115, color: "#1a1917" },
  { text: "DKK", x: 1269.5, y: 406.7, size: 11.3, color: INK, align: "center" },
  { text: "USD", x: 1317.8, y: 406.5, size: 10.9, tracking: 0.02, color: INK, align: "center" },
  { text: "CATEGORY", x: 545.6, y: 499.1, size: 13.45, color: "#a6a6a3" },
  { text: "MERCHANT / DESCRIPTION", x: 682.1, y: 499.15, size: 13.6, color: "#a6a6a3" },
  { text: "AMOUNT", x: RIGHT - 0.5, y: 499, size: 13.4, color: "#a6a6a3", align: "right" },
];

interface Expense {
  readonly category: keyof typeof TAGS;
  readonly merchant: string;
  readonly note: string;
  readonly amount: string;
}

const TAGS = {
  FOOD: { width: 49.1, back: "#e7eeeb", ink: "#2b3d35" },
  TRANSPORT: { width: 82.9, back: "#e8e9f0", ink: "#1f2237" },
} as const;

/** One for each row of the table, from the second line down. */
const EXPENSES: readonly Expense[] = [
  { category: "FOOD", merchant: "CAFÉ GAMMEL STARND", note: "Stjerneskud, Carlsberg 0.5L, Kaffe", amount: "345.00" },
  { category: "FOOD", merchant: "KOBENHAVN KAFFE RISTERI", note: "Flat White and Kanelsnegl", amount: "82.00" },
  {
    category: "TRANSPORT", merchant: "DANTAXI 4X48", amount: "299.00",
    note: "Taxi ride including start fee, 12.5 km distance, and 22 minutes duration",
  },
];

/** "HEJ, CHANEL" is lettered in a humanist sans that the film uses nowhere else, so it comes as outlines. */
const GREETING = { x: 85.4, baseline: 176.7 } as const;
const HEJ = parsePath(
  "M.1 -26.1H3.5V-15.1H16.2V-26.1H19.5V0H16.2V-12.5H3.5V0H.1Z"
  + "M25.5 -26.1H39.2V-23.4H28.8V-15.1H38.9V-12.5H28.8V-2.7H40.1V0H25.5Z"
  + "M50.4 -26.1H54V-7.8C54 -2.4 50.7 .3 45.5 .3Q43.8 .3 42.4 -.2L42.8 -2.8Q44 -2.4 45.3 -2.4C48.7 -2.4 50.4 -4.2 50.4 -8.1Z"
  + "M58.8 -4.7H62.7L59.1 4.7H56.5Z",
);
const CHANEL = parsePath(
  "M93.1 -23.2Q90.4 -24.2 88 -24.2C81.2 -24.2 77 -20 77 -13.3C77 -6.6 81.1 -2.4 87.6 -2.4Q90.4 -2.4 93 -3.3L93.3 -.8"
  + "Q90.8 .4 87.1 .4C78.8 .4 73.5 -4.8 73.5 -13.1C73.5 -21.4 79.3 -27 87.9 -27Q91.5 -27 93.8 -25.9Z"
  + "M97.5 -26.1H100.9V-15.1H113.8V-26.1H117.3V0H113.8V-12.5H100.9V0H97.5Z"
  + "M129.6 -26.1H134L142.6 0H138.9L136.4 -8.1H126.8L124.5 0H121ZM127.8 -10.9H135.5L131.7 -22.8Z"
  + "M146.4 -26.1H150.8L163 -5.9V-26.1H166.2V0H162.3L149.7 -21.3V0H146.4Z"
  + "M172 -26.1H186.4V-23.4H175.5V-15.1H185.5V-12.5H175.5V-2.7H186.8V0H172Z"
  + "M191.1 -26.1H194.5V-2.7H205.7V0H191.1Z",
);

export function drawExpenseApp(stage: Stage, board: Plane, press = 1): void {
  stage.fill(board, BOARD, PAPER);
  stage.clipped(board, BOARD, () => {
    for (const [card, color] of CARDS) {
      stage.fill(board, card, color);
      stage.stroke(board, card, 0.7, HAIRLINE);
    }
    drawHeader(stage, board);
    drawUpload(stage, board);
    drawConnection(stage, board, press);
    drawBudget(stage, board);
    drawTable(stage, board);
    for (const { text, x, y, color, font = "sansMedium", size, tracking, align } of LABELS) {
      stage.text(board, text, x, y, { font, size, tracking, align }, color);
    }
  });
}

function drawHeader(stage: Stage, board: Plane): void {
  stage.fill(board, roundedRect(64.9, 16.3, 43.7, 43.4, 4.5), BRICK);
  drawPortrait(stage, board, 1293.2, 37.8, 17.7);
  drawSymbol(stage, board, "exit_to_app", 1356.1, 37.6, 23.1, BRICK);
  const greeting = within(board, GREETING.x, GREETING.baseline);
  stage.fill(greeting, HEJ, "#0a0a09");
  stage.fill(greeting, CHANEL, BRICK);
}

function drawUpload(stage: Stage, board: Plane): void {
  const [x, y] = [278.7, 307.2];
  stage.stroke(board, circle(x, y, 23.2), 7.2, "#e9e5dc");
  stage.stroke(board, circle(x, y, 23.2), 6, WHITE);
  drawSymbol(stage, board, "upload", x, y + 0.3, 25.8, "#141312");
  stage.fill(board, roundedRect(127.4, 487.5, 302.3, 49.6, 24.8), INK);
}

/** The status line, and the button that opens the spreadsheet; `press` below 1 is a finger on it. */
function drawConnection(stage: Stage, board: Plane, press: number): void {
  stage.fill(board, circle(183.4, 675.6, 3.7), "#56a65b");
  const button = within(board, 279.6, 717.2, press);
  const outline = roundedRect(-174.5, -23.2, 349, 46.4, 16.5);
  stage.fill(button, outline, WHITE);
  stage.stroke(button, outline, 1.15, "#e0dcd6");
  drawAppIcon(stage, button, sheets, -60.4, 0.1, 18.7);
  stage.text(button, "OPEN SPREADSHEET", -28.2, 3.45, { font: "sansMedium", size: 10.47 }, BLACK);
}

function drawBudget(stage: Stage, board: Plane): void {
  const track = roundedRect(1076.6, 215.1, 270.6, 12.9, 6.45);
  stage.fill(board, track, WHITE);
  stage.stroke(board, track, 0.7, "#e4e2dd");
  stage.fill(board, roundedRect(1076.6, 216.1, 223.8, 10.9, 5.45), BRICK);
}

function drawTable(stage: Stage, board: Plane): void {
  for (const y of ROWS) stage.stroke(board, line([TABLE.left, y], [TABLE.right, y]), 1.1, RULE);
  stage.fill(board, roundedRect(1241.1, 384.6, 105, 35.5, 7.5), "#f2f0e9");
  stage.fill(board, roundedRect(1245.3, 388.8, 48.3, 27.2, 4.5), CARD);
  EXPENSES.forEach(({ category, merchant, note, amount }, i) => {
    const top = ROWS[i + 1];
    const { width, back, ink } = TAGS[category];
    stage.fill(board, roundedRect(545.3, top + 34.7, width, 24.5, 3.9), back);
    stage.text(board, category, 545.4 + width / 2, top + 50.8, { font: "sansMedium", size: 11.1, align: "center" }, ink);
    stage.text(board, merchant, 681.9, top + 45.6, { font: "sansMedium", size: 11.17, tracking: 0.007 }, "#232220");
    stage.text(board, note, 681.7, top + 56.2, { font: "sansMedium", size: 9.17 }, "#cbcbc8");
    stage.text(board, amount, RIGHT - 0.35, top + 46.45, { font: "sansMedium", size: 15.1, tracking: 0.0275, align: "right" }, "#141413");
    stage.text(board, "DKK", RIGHT - 0.1, top + 58.2, { font: "sansMedium", size: 11.18, align: "right" }, "#a3a29f");
  });
}
