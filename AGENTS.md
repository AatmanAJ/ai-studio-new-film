# Working on this film

A 68-second film drawn by TypeScript on Canvas 2D: 2,041 frames, 3840x2160, 29.97 fps. `README.md` explains how it works.
This file is what you need to change it safely.

## Set up

```sh
gh repo fork AatmanAJ/ai-studio-new-film --clone && cd ai-studio-new-film
npm install          # Node 22.18+; ffmpeg with libx264 on PATH
npm run build        # out/ai-studio-new-film.mp4
```

Node runs the TypeScript directly, so there is no compile step. Run everything from the repository root.

## Look at what you change

You cannot judge a frame from its code. Render it and open the image.

```sh
npm run still -- 120 480 1890                # out/stills/00120.png ...
npm run still -- 600:640:5 --scale 0.5       # every 5th frame from 600 up to 640
npm run render -- --from 600 --to 735 --scale 1   # out/picture.mp4 with only those frames, in 1080p
npm run build && npm run sheet               # the whole film, then one frame a second on out/contact-sheet.jpg
```

Check both sides of every cut: the last frame of one scene and the first of the next.

Sound is the same. `npm run sound -- --stems` writes the mix and each stem to `out/audio/` in seconds and prints their
loudness. Listen to them, or give them to a model that can hear; do not describe a sound you have not checked.

Before you call a change done: `npm run typecheck`, `npm test`, and a render. CI runs all three.

## Where things are

| To change | Go to |
| --- | --- |
| Which scene owns which frames, the film's length | `src/film.ts` |
| Words, timing and layout of a shot | the scene in `src/scenes/`, as data near the top of the file |
| A camera move or an animated position | `src/tracks/<scene>.json`: `[frame, value]` pairs per channel, straight lines between them |
| Colours that several scenes share | `src/palette.ts` |
| Fonts | `src/engine/type.ts`, `assets/fonts/` and `tools/build_fonts.py` |
| Icons | `src/parts/symbols.json`; `python3 tools/fetch_symbols.py NAME` adds a Material Symbol |
| The prompt box and its buttons | `src/parts/composer.ts`, `build-button.ts`, `chips.ts` |
| The coloured rims and waves | `src/parts/rainbow-rim.ts`, `flow-rim.ts`, `wave.ts` |
| The phone, its home screen and the weather app | `src/parts/phone.ts`, `home-screen.ts`, `weather-app.ts` |
| The miniature city | `src/parts/city/`: `model.ts` lists what stands in it, `render.ts` lights it, `city.ts` puts it on the phone |
| Glows and lens blur | `src/engine/light.ts`, through `stage.glow` and `stage.defocus` |
| Sound effects | `src/sound/effects.ts` (cues, by frame) and `recordings.ts` (files and takes) |
| The music's notes | `src/sound/score.ts`: parts by bar, lines in sixteenths; the notation is at the top |
| The band: levels, panning, samples | `src/sound/instruments.ts` and `audio/instruments/` |

A scene can be one file or a file with a folder of the same name; the file holds `draw(stage, frame)`.

## Rules the code depends on

- **A frame depends on its number only.** `draw` gets the absolute film frame. No clock, no `Math.random` (use
  `src/engine/random.ts` with a fixed seed), and nothing remembered from the last frame: workers paint out of order.
- **Everything is absolute frames.** Moving a scene in `film.ts` does not move the numbers inside it, its track or its
  sound cues. Shift all of them together.
- **Keys are linear.** A fast move has a key on every frame it needs. Move one key of such a run and look at both
  neighbours too.
- **Sound cues are frames too**: 1 frame is 1,601.6 samples, and the mixer puts a recording's transient on the cue.
- **Music is bars**: bar `n` starts `0.315 + 2 * (n - 1)` seconds into the score. The tape stops before bar 16 and loses an
  eighth of a second there, so from bar 16 on (30.44 s) add 0.125 s. Move a scene and its music moves in `score.ts`, by hand.
- **Draw through `Stage`**, on a `Plane`. Coordinates are 1920x1080 pixels on the `SCREEN` plane whatever the scale.
- **Never blur or add light with the canvas's own filters over a large dark area.** It bands. Use `stage.glow`.
- Scenes run in Node and in the browser: no Node imports outside `src/cli`, `src/sound` and `src/engine/node.ts`.
- `out/` is generated. Do not commit it.

## Make it your own film

1. Replace the brand first. Google's names, logos and icons are not covered by the licence:
   `grep -rniE "google|gemini|android|gmail" src/scenes src/parts` finds the words; `src/parts/mark.ts`, `wordmark.json`,
   `sparkle.ts`, `app-icons.ts` and `chip-icons.ts` draw the marks.
2. Set your colours in `src/palette.ts`, and the rims' colours in the scenes.
3. Keep, cut or reorder scenes in `src/film.ts`, then update `FRAMES`.
4. Rewrite the score in `src/sound/score.ts`, or bring a track: see `audio/music/README.md`.
5. Credit any recording you add in `audio/CREDITS.md`, with its licence. Do not add one you may not redistribute.
