/** The browser window with the spreadsheet "Copenhagen Expenses", drawn flat; the scene tilts it. */
import { within, type Plane } from "../../engine/geometry.ts";
import { circle, line, parsePath, polygon, rect, roundedRect, type Path } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import type { TextStyle } from "../../engine/type.ts";
import { BLACK, WHITE } from "../../palette.ts";
import { drawAppIcon, sheets } from "../../parts/app-icons.ts";
import { drawSymbol } from "../../parts/symbols.ts";
import { drawGrid } from "./grid.ts";
import { drawIcon, type Icon } from "./icons.ts";

/** The window runs out of the frame on the right and at the bottom. */
const WIDTH = 1980;
const HEIGHT = 1100;
const WINDOW = roundedRect(-3.4, 0.2, WIDTH, HEIGHT, 30);
/** Its green shows as a thin frame round the page. */
const EDGE = -1.6;

const CHROME = "#298f44";
const CHROME_LIGHT = "#6bc383";
const ON_CHROME = "#f1faf3";
const SHEET_HEADER = "#f8f9fc";
const TOOLBAR = "#ebf1f9";
const DIVIDER = "#ccd2da";

const TITLE = "Copenhagen Expenses";
/** The sheet's id is made up: it opens nothing. */
const ADDRESS = "https://docs.google.com/spreadsheets/d/1tKYwWLUNZbZSh6U0NZx2zztvEfSSh8kbXboKUdUAdT3/";

/** The open tab with the strip that the address bar lies on, in one outline. */
const TAB: Path = parsePath(
  `M${EDGE} 85.4A17 17 0 0 1 ${EDGE + 17} 68.4H101A17 17 0 0 0 118 51.4V28A17 17 0 0 1 135 11H467.5A17 17 0 0 1 484.5 28V51.4A17 17 0 0 0 501.5 68.4`
  + `H${WIDTH}V130.9H${EDGE}Z`,
);

/** The close, minimise and zoom buttons. */
const LIGHTS = [[29.3, "#ff5e54"], [54.8, "#feba2e"], [80, "#25c63f"]] as const;

const CHROME_ICONS: readonly Icon[] = [
  { name: "close", x: 457.2, y: 40.2, size: 27 },
  { name: "add", x: 512.6, y: 39.9, size: 34 },
  { name: "arrow_back", x: 29.8, y: 100, size: 31 },
  { name: "arrow_forward", x: 79.8, y: 100, size: 31, alpha: 0.5 },
  { name: "reload", x: 126, y: 100.7, size: 24 },
  { name: "siteSettings", x: 187.8, y: 99.2, size: 24, alpha: 0.8 },
];

const HEADER_ICONS: readonly Icon[] = [
  { name: "star", x: 411.7, y: 163.9, size: 34 },
  { name: "folder", x: 466.9, y: 163.9, size: 33 },
  { name: "cloud_done", x: 522.1, y: 163.5, size: 35 },
  { name: "oldHistory", x: 1710.8, y: 183.6, size: 40 },
  { name: "comment", x: 1794.9, y: 183.7, size: 41 },
];

const MENU: ReadonlyArray<readonly [x: number, name: string]> = [
  [98.3, "File"], [153.6, "Edit"], [212.5, "View"], [281.1, "Insert"], [358.7, "Format"], [450.5, "Data"], [518.2, "Tools"],
  [591, "Extensions"], [715.6, "Help"],
];

/** The middle line of the toolbar. */
const TOOLS_Y = 263.5;
const TOOLS: readonly Icon[] = [
  { name: "search", x: 64.9, y: TOOLS_Y, size: 32.5 },
  { name: "oldUndo", x: 120.2, y: TOOLS_Y, size: 33 },
  { name: "oldRedo", x: 175.5, y: TOOLS_Y, size: 33 },
  { name: "print", x: 230.7, y: TOOLS_Y, size: 33 },
  { name: "paintRoller", x: 286.2, y: TOOLS_Y, size: 33 },
  { name: "arrow_drop_down", x: 396.5, y: TOOLS_Y, size: 32 },
  { name: "arrow_drop_down", x: 544.5, y: TOOLS_Y, size: 32 },
  { name: "remove", x: 622.1, y: TOOLS_Y + 0.25, size: 37 },
  { name: "add", x: 705.6, y: TOOLS_Y, size: 34 },
  { name: "format_bold", x: 783.7, y: 262.5, size: 34 },
  { name: "format_italic", x: 838.9, y: 262.3, size: 32 },
  { name: "strikethrough", x: 893.8, y: 263.6, size: 33 },
  { name: "palette", x: 1026.5, y: 260.3, size: 22 },
  { name: "textDirection", x: 1081.8, y: 263.7, size: 33 },
  { name: "border_all", x: 1137.1, y: TOOLS_Y + 0.25, size: 33 },
  { name: "format_align_right", x: 1214.6, y: TOOLS_Y + 0.25, size: 33 },
  { name: "alignBottom", x: 1269.8, y: TOOLS_Y + 0.25, size: 33 },
  { name: "wrapText", x: 1325.2, y: TOOLS_Y + 0.25, size: 33 },
  { name: "more_vert", x: 1402.5, y: TOOLS_Y + 0.25, size: 33 },
];
const DIVIDERS = [435.7, 584, 745, 988.5, 1176.5, 1364.5] as const;

const sans = (size: number, align: TextStyle["align"] = "left"): TextStyle => ({ font: "sans", size, align });

export function drawBrowser(stage: Stage, plane: Plane): void {
  stage.fill(plane, WINDOW, CHROME);
  stage.clipped(plane, WINDOW, () => {
    drawChrome(stage, plane);
    stage.fill(plane, rect(EDGE, 130.9, WIDTH, HEIGHT), WHITE);
    stage.fill(plane, rect(EDGE, 130.9, WIDTH, 176.6), SHEET_HEADER);
    drawHeader(stage, plane);
    drawToolbar(stage, plane);
    drawFormulaBar(stage, plane);
    drawGrid(stage, plane, WIDTH, HEIGHT);
  });
}

function drawChrome(stage: Stage, plane: Plane): void {
  for (const [x, color] of LIGHTS) stage.fill(plane, circle(x, 35.8, 8), color);
  stage.fill(plane, TAB, CHROME_LIGHT);
  stage.fill(plane, circle(145.4, 40, 14.3), WHITE);
  drawAppIcon(stage, plane, sheets, 145.4, 39.5, 14.4);
  stage.text(plane, TITLE, 166.1, 49.1, { font: "ui", size: 25.35, tracking: -0.0185 }, ON_CHROME);

  stage.fill(plane, roundedRect(162.1, 73.3, WIDTH, 51.8, 25.9), CHROME);
  stage.fill(plane, circle(187.8, 99.3, 20.5), "#409a58");
  stage.text(plane, ADDRESS, 224.2, 106.15, { font: "uiMedium", size: 19.4, tracking: -0.03 }, ON_CHROME);
  drawIcons(stage, plane, CHROME_ICONS, ON_CHROME);
}

function drawHeader(stage: Stage, plane: Plane): void {
  drawDocument(stage, within(plane, 35, 158));
  stage.text(plane, TITLE, 97.7, 174, sans(26.65), BLACK);
  drawIcons(stage, plane, HEADER_ICONS, BLACK);
  for (const [x, name] of MENU) stage.text(plane, name, x, 213.7, sans(21.45), BLACK);
}

/** The Sheets file icon: a green page with a folded corner and a little table. */
function drawDocument(stage: Stage, page: Plane): void {
  stage.fill(page, parsePath("M3 0H23.3L37.3 14V48A3 3 0 0 1 34.3 51H3A3 3 0 0 1 0 48V3A3 3 0 0 1 3 0Z"), "#1ea264");
  stage.fill(page, polygon([[23.3, 14], [37.3, 14], [37.3, 21]]), "#21865a");
  stage.fill(page, polygon([[23.3, 0], [37.3, 14], [23.3, 14]]), "#87d0af");
  stage.fill(page, rect(9.3, 24.4, 19.4, 17.8), WHITE);
  for (const y of [27.3, 32.2, 37.1]) for (const x of [12, 20.2]) stage.fill(page, rect(x, y, 5.9, 2.5), "#1ea264");
}

function drawToolbar(stage: Stage, plane: Plane): void {
  stage.fill(plane, roundedRect(26.5, 236, WIDTH, 55, 27.5), TOOLBAR);
  drawIcons(stage, plane, TOOLS, BLACK);
  for (const x of DIVIDERS) stage.stroke(plane, line([x, 247], [x, 281]), 1.6, DIVIDER);
  stage.text(plane, "100%", 324.4, 271.7, sans(21.6), BLACK);
  stage.text(plane, "Default", 457.1, 271.6, sans(21.6), BLACK);
  stage.stroke(plane, roundedRect(644, 247.2, 39.4, 32.6, 4.5), 1.4, "#878c94");
  stage.text(plane, "10", 663.6, 270, sans(16.6, "center"), BLACK);
  // The text colour is black and the fill colour white: a bar under each letter says so.
  stage.text(plane, "A", 949.3, 267.3, sans(20.5, "center"), BLACK);
  stage.fill(plane, rect(935.3, 273.9, 28, 4), BLACK);
  stage.fill(plane, rect(1013, 273.9, 28, 4), WHITE);
}

function drawFormulaBar(stage: Stage, plane: Plane): void {
  stage.text(plane, "E5", 26.1, 343.5, sans(21.9), BLACK);
  drawSymbol(stage, plane, "arrow_drop_down", 122.8, 335.5, 32, BLACK);
  stage.stroke(plane, line([151.2, 319], [151.2, 351.5]), 1.6, "#cfcfcf");
  drawSymbol(stage, plane, "functions", 178.3, 335.5, 33, "#aeaeae");
}

function drawIcons(stage: Stage, plane: Plane, icons: readonly Icon[], color: string): void {
  for (const icon of icons) drawIcon(stage, plane, icon, color);
}
