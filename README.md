# ai-studio-new-film

![Twelve frames from the film](docs/preview.png)

A 68-second product film rendered entirely from TypeScript: 2,041 frames in 4K at 29.97 fps, plus its soundtrack, from one
command. No video footage, no photographs and no After Effects project went into it. Every frame is a pure function of
its number.

https://github.com/user-attachments/assets/59dccba3-4e7b-48c8-849c-663abe29fb67

The video is a 1080p copy. The build makes the film in 4K.

Fork it and make it yours. If you are a coding agent, start with [AGENTS.md](AGENTS.md).

It is a study: a shot-for-shot recreation in code of the film "Everything new in Google AI Studio", made to learn how that
film moves. It is unofficial, and not affiliated with or endorsed by Google. The names, logos, icons and design that appear
in it belong to their owners. If you build on it, swap in your own brand (see [Licences](#licences)).

## Build it

You need Node 22.18 or newer and `ffmpeg` with libx264 on your `PATH`.

```sh
npm install
npm run build        # picture + sound -> out/ai-studio-new-film.mp4
```

Rendering uses every core but one and no GPU. On 16 vCPUs the 4K picture takes about four minutes; add
`-- --scale 1` to `npm run render` for a 1080p draft in one.

| Command | What it does |
| --- | --- |
| `npm run dev` | Plays the film live in the browser, with a scrubber. Space plays, the arrow keys step a frame. |
| `npm run still -- 120 480 1890` | Renders single frames to PNG. |
| `npm run render -- --from 600 --to 735` | Renders a range. |
| `npm run sound -- --stems` | Mixes the soundtrack, and writes music and effects separately. |
| `npm run mux` | Joins the picture and the soundtrack again, without rendering. |
| `npm run sheet` | Makes a timecoded contact sheet from the finished MP4. |
| `npm test` and `npm run typecheck` | The checks. |

## How it works

```
src/film.ts        the running order: which scene owns which frames
src/scenes/        one module per scene, each exporting draw(stage, frame)
src/parts/         things more than one scene uses: the prompt box, the phone, the app icons, the city
src/tracks/        keyframes as JSON: cameras, positions, sizes
src/engine/        the renderer: stage, light, paths, type, easing, tracks
src/sound/         the soundtrack as data, and the mixer that plays it
src/cli/           render, sound, mux, still, sheet, compare
web/               the browser player
```

**Picture.** `Stage` is a thin layer over Canvas 2D that draws vector paths and glyph outlines on projective planes. A
plane is a 3x3 homography, so text in perspective is drawn as real outlines, never as a stretched bitmap, and everything
is as sharp in 4K as in 1080p. The same code paints to Skia in Node and to a `<canvas>` in the browser.

**Light.** Nearly every shot is a soft glow on black. An 8-bit canvas has about 40 levels for a dark glow that fades over
half the screen, and each one shows as a band. [`src/engine/light.ts`](src/engine/light.ts) draws a glow small, blurs it
in floating point, and adds it with a dither that turns the steps into noise too fine to see. Lens blurs mix linear light,
so white swells on black the way it does on film.

**The city.** The miniature city is a small 3D model, and [`src/parts/city`](src/parts/city) is the ray tracer that
renders it: buildings, trees, people and clouds as triangles in a tree of boxes, seen by a camera with no perspective,
under one wide sun, an open sky and light that bounces once. It is modelled the first time a frame needs it, which holds
the browser player up for about three seconds.

**Time.** A scene gets the absolute frame number and nothing else. There is no clock, no state carried between frames, and
every random choice comes from a fixed seed. Workers can therefore paint frames in any order, and a frame rendered alone
is identical to the same frame in the full film. `npm test` checks that.

**Sound.** The soundtrack is two tables:

- [`src/sound/effects.ts`](src/sound/effects.ts): every effect, by frame. The mixer finds the transient in the recording
  and puts that sample on the frame, not the start of the file.
- [`src/sound/score.ts`](src/sound/score.ts): the music, 34 bars at 120 BPM, written as rows of sixteenths
  (`"b1 = . . fs1!"`). A small sampler plays it on the instruments in
  [`src/sound/instruments.ts`](src/sound/instruments.ts).

[`src/sound/buses.ts`](src/sound/buses.ts) mixes them, stops the tape while the rocket is drawn, and `npm run sound`
masters the result to -14 LUFS with 2 dB of headroom for AAC. No sound is synthesised by code: the bass is a recording of
a Juno-6, the claps are hands, water is water.

**Encoding.** RGB is converted to limited-range BT.709 and tagged as such, and a failed or short encode stops the build.

## Change it

- **Words and timing** live in the scene modules, as plain data near the top of each file.
- **Colours** are in [`src/palette.ts`](src/palette.ts).
- **Music** is in [`src/sound/score.ts`](src/sound/score.ts), in a notation explained at the top of the file.
  [`audio/music/README.md`](audio/music/README.md) shows how to use a track of your own instead.
- **Moves** are in `src/tracks/*.json`, as `[frame, value]` pairs per channel.
- **A new scene** is a module with `draw(stage, frame)` and one line in [`src/film.ts`](src/film.ts).

`src/cli/compare.ts` puts any frame next to a reference frame with an amplified difference and a mean error, which is how
the scenes here were checked. It needs a folder of reference frames that you supply; none are included.

## How close it is

Measured against the film it studies, decoded frame by frame at 480x270, the mean difference is 0.78 on a scale of 0 to
255. These parts are deliberately different or approximate:

- The profile picture is an invented face, drawn in code. It is nobody.
- The miniature city was modelled by eye. Its layout, light and camera follow the original; single buildings do not.
- The melodies and recordings are its own. Tempo, sections, and the moments that make a sound follow the original.
- The browser's address bar is set in Inter, because the original's font may not be redistributed.

## Licences

| What | Licence |
| --- | --- |
| Code, the city and the score | [MIT](LICENSE) |
| Google Sans in `assets/fonts` | SIL Open Font License 1.1, [text alongside](assets/fonts/OFL-GoogleSans.txt) |
| Inter 3.19 in `assets/fonts` | SIL Open Font License 1.1, [text alongside](assets/fonts/OFL-Inter.txt) |
| Icons and drawn lettering | Apache 2.0, ISC and MIT, credited in [`assets/CREDITS.md`](assets/CREDITS.md) |
| Recordings in `audio/effects` and `audio/instruments` | CC0 1.0, credited one by one in [`audio/CREDITS.md`](audio/CREDITS.md) |
| `docs/preview.png` and any render of the film | Here to show the film, not MIT: they carry the names and design described below |

The MIT licence covers the code. It does not cover the Google, Google AI Studio, Gemini, Android, Gmail, Drive, Meet,
Calendar and Sheets names, logos and icons, or the design of the original film, whose layout, timing and colours were
measured from it.
