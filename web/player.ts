/**
 * The film in a browser, painted live by the same code that renders the MP4. The soundtrack is the clock when it has
 * been built (`npm run sound`); without it the film plays silently.
 */
import { Stage, WIDTH } from "../src/engine/stage.ts";
import { registerSurfaces } from "../src/engine/surface.ts";
import { FONT_FILES, registerFont, type FontName } from "../src/engine/type.ts";
import { FPS, FRAMES, openFilm, sceneAt } from "../src/film.ts";

const find = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const canvas = find<HTMLCanvasElement>("screen");
const button = find<HTMLButtonElement>("play");
const scrub = find<HTMLInputElement>("scrub");
const readout = find<HTMLOutputElement>("readout");
scrub.max = String(FRAMES - 1);

for (const [name, file] of Object.entries(FONT_FILES)) {
  registerFont(name as FontName, await (await fetch(`/assets/fonts/${file}`)).arrayBuffer());
}
registerSurfaces((width, height) => {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [width, height];
  return sheet.getContext("2d")!;
});
const paint = await openFilm();
const screen = canvas.getContext("2d")!;
const scale = canvas.width / WIDTH;
screen.scale(scale, scale);
const stage = new Stage(screen, scale);
const soundtrack = await loadSoundtrack();

let frame = Number(new URLSearchParams(location.search).get("frame") ?? 0);
/** When playing: the frame and the clock reading at which playback began. */
let playing: { frame: number; since: number } | undefined;

const clock = (): number => soundtrack?.currentTime ?? performance.now() / 1000;

function show(next: number): void {
  frame = Math.min(FRAMES - 1, Math.max(0, next));
  paint(stage, frame);
  scrub.value = String(frame);
  readout.value = `${(frame / FPS).toFixed(2)} s  f${frame}  ${sceneAt(frame).name}`;
}

async function play(): Promise<void> {
  if (frame === FRAMES - 1) show(0);
  if (soundtrack) {
    soundtrack.currentTime = frame / FPS;
    await soundtrack.play();
  }
  playing = { frame, since: clock() };
  button.textContent = "Pause";
  requestAnimationFrame(tick);
}

function pause(): void {
  playing = undefined;
  soundtrack?.pause();
  button.textContent = "Play";
}

function tick(): void {
  if (!playing) return;
  const now = playing.frame + Math.floor((clock() - playing.since) * FPS + 1e-6);
  if (now !== frame) show(now);
  if (now >= FRAMES - 1) pause();
  else requestAnimationFrame(tick);
}

const toggle = (): void => void (playing ? pause() : play());

function step(by: number): void {
  pause();
  show(frame + by);
}

button.addEventListener("click", toggle);
scrub.addEventListener("input", () => {
  pause();
  show(scrub.valueAsNumber);
});
addEventListener("keydown", (event) => {
  const actions: Record<string, () => void> = {
    " ": toggle,
    ArrowLeft: () => step(event.shiftKey ? -FPS : -1),
    ArrowRight: () => step(event.shiftKey ? FPS : 1),
  };
  const action = actions[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});
show(frame);

function loadSoundtrack(): Promise<HTMLAudioElement | undefined> {
  return new Promise((resolve) => {
    const audio = new Audio("/out/audio/soundtrack.wav");
    audio.addEventListener("canplaythrough", () => resolve(audio), { once: true });
    audio.addEventListener("error", () => resolve(undefined), { once: true });
  });
}
