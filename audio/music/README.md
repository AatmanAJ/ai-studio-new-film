# Bring your own music

This folder is ignored by git, so a track you may not share stays on your machine. Put one here and use it in place of
the score:

```sh
npm run sound -- --music audio/music/track.mp3 && npm run mux
```

It starts with the film, is levelled to sit under the effects, and follows the closing fade in `src/sound/score.ts`. The
picture is cut to 120 BPM: bar 1 begins at 0.315 s, the logo opens on bar 5 (8.32 s) and the last word lands on bar 32.
