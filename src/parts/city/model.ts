/** Everything in the miniature city as one solid. */
import { buildAcademy } from "./academy.ts";
import { buildArena } from "./arena.ts";
import { buildHangar } from "./hangar.ts";
import { plant } from "./nature.ts";
import { layGround, peopleAndBicycles } from "./props.ts";
import { Solid } from "./solid.ts";

export function buildCity(): Solid {
  const solid = new Solid();
  layGround(solid);
  buildAcademy(solid);
  buildArena(solid);
  buildHangar(solid);
  plant(solid);
  peopleAndBicycles(solid);
  return solid;
}
