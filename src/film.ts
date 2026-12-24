/** The running order. A film frame is a pure function of its number: scene lookup, then paint. */
import type { Stage } from "./engine/stage.ts";

/** NTSC rate: 29.97 frames a second, exactly. */
export const FRAME_RATE = "30000/1001";
export const FPS = 30000 / 1001;
export const FRAMES = 2041;

export interface SceneModule {
  /** Paints one frame. `frame` is the absolute film frame and the only input. */
  readonly draw: (stage: Stage, frame: number) => void;
}

export interface Scene {
  readonly name: string;
  /** First frame, and the frame after the last. */
  readonly from: number;
  readonly to: number;
  readonly load: () => Promise<SceneModule>;
}

export const SCENES: readonly Scene[] = [
  { name: "opening", from: 0, to: 102, load: () => import("./scenes/opening.ts") },
  { name: "connect", from: 102, to: 243, load: () => import("./scenes/connect.ts") },
  { name: "mark", from: 243, to: 313, load: () => import("./scenes/mark.ts") },
  { name: "prompt", from: 313, to: 458, load: () => import("./scenes/prompt.ts") },
  { name: "gemini", from: 458, to: 606, load: () => import("./scenes/gemini.ts") },
  { name: "dashboard", from: 606, to: 719, load: () => import("./scenes/dashboard.ts") },
  { name: "publish", from: 719, to: 829, load: () => import("./scenes/publish.ts") },
  { name: "toolbar", from: 829, to: 883, load: () => import("./scenes/toolbar.ts") },
  { name: "rocket", from: 883, to: 963, load: () => import("./scenes/rocket.ts") },
  { name: "published", from: 963, to: 1032, load: () => import("./scenes/published.ts") },
  { name: "android", from: 1032, to: 1137, load: () => import("./scenes/android.ts") },
  { name: "ideas", from: 1137, to: 1234, load: () => import("./scenes/ideas.ts") },
  { name: "request", from: 1234, to: 1442, load: () => import("./scenes/request.ts") },
  { name: "weather", from: 1442, to: 1548, load: () => import("./scenes/weather.ts") },
  { name: "editor", from: 1548, to: 1634, load: () => import("./scenes/editor.ts") },
  { name: "install", from: 1634, to: 1694, load: () => import("./scenes/install.ts") },
  { name: "home", from: 1694, to: 1824, load: () => import("./scenes/home.ts") },
  { name: "wild", from: 1824, to: 1870, load: () => import("./scenes/wild.ts") },
  { name: "finale", from: 1870, to: 2041, load: () => import("./scenes/finale.ts") },
];

export const sceneAt = (frame: number): Scene => {
  const scene = SCENES.find((s) => frame >= s.from && frame < s.to);
  if (!scene) throw new RangeError(`frame ${frame} is outside the film (0-${FRAMES - 1})`);
  return scene;
};

/** Minutes, seconds and frames, counted at 30 a second. */
export function timecode(frame: number): string {
  const parts = [Math.floor(frame / 1800), Math.floor(frame / 30) % 60, frame % 30];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

/** Loads the scenes that hold `frames` (all of them by default) and returns the frame painter. */
export async function openFilm(frames?: readonly number[]): Promise<(stage: Stage, frame: number) => void> {
  const wanted = frames ? new Set(frames.map(sceneAt)) : new Set(SCENES);
  const loaded = new Map(await Promise.all([...wanted].map(async (s) => [s, await s.load()] as const)));
  return (stage, frame) => {
    const scene = loaded.get(sceneAt(frame));
    if (!scene) throw new Error(`the scene for frame ${frame} was not loaded`);
    stage.background("#000000");
    scene.draw(stage, frame);
  };
}
