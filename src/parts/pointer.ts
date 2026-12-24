/** The pointer that clicks its way through the film: a white arrowhead with a thick green edge and round corners. */
import { rotated, within, type Plane } from "../engine/geometry.ts";
import { polygon, type Path } from "../engine/path.ts";
import type { Stage } from "../engine/stage.ts";
import { WHITE } from "../palette.ts";

/*
 * Both outlines are for a pointer one unit tall that points to the upper left. The green one is drawn with a round pen,
 * which gives it its corners; the white one lies on top of it and has sharp corners.
 */
const GREEN_BODY: Path = polygon([[0.0296, 0.05], [0.6686, 0.689], [0.2944, 0.689], [0.0296, 0.9537]]);
const WHITE_BODY: Path = polygon([[0.0548, 0.1108], [0.6078, 0.6638], [0.2841, 0.6638], [0.0548, 0.8931]]);
const PEN = 0.1564;
const GREEN = "#33a852";

/** `size` is the height of the pointer in units of the plane; `turn` leans it clockwise about its tip, in radians. */
export function drawPointer(stage: Stage, plane: Plane, x: number, y: number, size: number, turn = 0): void {
  const own = rotated(within(plane, x, y, size), turn);
  stage.fill(own, GREEN_BODY, GREEN);
  stage.stroke(own, GREEN_BODY, PEN, GREEN);
  stage.fill(own, WHITE_BODY, WHITE);
}
