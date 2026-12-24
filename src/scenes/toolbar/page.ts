/** The expense app as the editor runs it: the right end of its navigation, and the card with the month's budget. */
import { within, type Plane } from "../../engine/geometry.ts";
import { circle, line, parsePath, rect, roundedRect, type Path } from "../../engine/path.ts";
import type { Stage } from "../../engine/stage.ts";
import type { TextStyle } from "../../engine/type.ts";
import { BLACK } from "../../palette.ts";
import { drawPortrait } from "../../parts/portrait.ts";

const PAPER = "#f6f4f0";
const NAVIGATION = "#fbf9f7";
const RULE = "#e8e6df";
const CARD = "#fbfbfb";
const CARD_EDGE = "#e2e0dc";
const INK = "#201e1c";
const GRAY = "#a09d99";
const RED = "#bb472f";

/** The page goes on past the left and the bottom of the frame. */
const LEFT = -900;
const TOP = 608.6;
const RIGHT = 1773.3;
/** The navigation leaves room for a scroll bar. */
const NAVIGATION_RIGHT = 1760.3;
const RULE_Y = 833;
const LINE = 3.7;

const CARD_SHAPE: Path = roundedRect(LEFT - 200, 982.6, 1586 - LEFT + 200, 800, 112);
const BUDGET_BAR: Path = roundedRect(685, 1297, 720, 60, 30);

const CAPITALS = { font: "uiSemiBold", size: 30.6, tracking: 0.2 } as const satisfies TextStyle;

const PORTRAIT = { x: 1429.4, y: 710.7, radius: 55 } as const;

/** The way out, in a box of 24 units. */
const LOG_OUT = parsePath("M9 21H5Q3 21 3 19V5Q3 3 5 3H9M16 17L21 12L16 7M21 12H9");
const LOG_OUT_BOX = { x: 1543.2, y: 686.1, unit: 2.04 } as const;

export function drawPage(stage: Stage, plane: Plane): void {
  stage.fill(plane, rect(LEFT, TOP, RIGHT - LEFT, 1200), PAPER);
  drawNavigation(stage, plane);
  drawBudget(stage, plane);
}

function drawNavigation(stage: Stage, plane: Plane): void {
  stage.fill(plane, rect(LEFT, TOP, NAVIGATION_RIGHT - LEFT, RULE_Y - TOP), NAVIGATION);
  stage.stroke(plane, line([LEFT, RULE_Y], [NAVIGATION_RIGHT, RULE_Y]), LINE, RULE);
  stage.fill(plane, rect(754.1, 825.1, 247.2, 6.3), RED);
  stage.text(plane, "DASHBOARD", 754.2, 721.3, CAPITALS, INK);
  stage.text(plane, "HISTORY", 1099.4, 721.3, CAPITALS, GRAY);
  const { x, y, radius } = PORTRAIT;
  stage.layer({ blur: 3, alpha: 0.12 }, (on) => on.fill(plane, circle(x, y + 3, radius), BLACK));
  drawPortrait(stage, plane, x, y, radius);
  const { x: left, y: top, unit } = LOG_OUT_BOX;
  stage.stroke(within(plane, left, top, unit), LOG_OUT, 2, RED, 1, "round");
}

/** Only its first lines are ever seen, while the shot pulls away. */
function drawBudget(stage: Stage, plane: Plane): void {
  stage.fill(plane, CARD_SHAPE, CARD);
  stage.stroke(plane, CARD_SHAPE, LINE, CARD_EDGE);
  stage.text(plane, "MONTHLY BUDGET", 681, 1233, { ...CAPITALS, font: "uiMedium", size: 29.5 }, GRAY);
  stage.text(plane, "KR. 10,000", 1464, 1233, { font: "uiSemiBold", size: 28, tracking: 0.06, align: "right" }, INK);
  stage.fill(plane, BUDGET_BAR, RED);
}
