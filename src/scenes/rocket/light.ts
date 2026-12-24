/** Light that both halves of the publishing shot share: the edge of the tile and the thread on the planet's rim. */
import { RIM } from "../../parts/horizon.ts";
import type { Halo, Thread } from "../../parts/tracer.ts";

/** Clockwise from the right. */
export const TILE_EDGE = [
  "#5d4c54", "#59505b", "#4a5067", "#3c544d", "#4e5a41", "#876128", "#844f27", "#7a3e2a", "#7d4d2d", "#7d6933", "#435f40", "#5f504c",
];

/** The light close to the thread, and the wide haze over the planet. */
export const RIM_LIGHT: readonly Halo[] = [
  { spread: 3, width: 3.2, gain: 0.49 },
  { spread: 12, width: 7, gain: 0.53 },
  { spread: 48, width: 20, gain: 0.55 },
];
export const RIM_HAZE: Halo = { spread: 170, width: 50, gain: 0.73 };

/** The thread as the planet's rim. */
export const RIM_THREAD: Omit<Thread, "head" | "change" | "colors"> = { path: RIM, dark: "below", light: [...RIM_LIGHT, RIM_HAZE] };

/** Its colours while it is still green from end to end. */
export const GREEN_LINE = "#3cd37d";
export const GREEN_LIGHT = "#11ab46";
