import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { easeOut, progress, smooth } from "./ease.ts";
import { localScale, multiply, rotated, SCREEN, toScreen, within } from "./geometry.ts";
import { line, parsePath, rect } from "./path.ts";
import { seeded } from "./random.ts";
import { hold, sample, Tracks, type TrackData } from "./track.ts";
import { flattened, trimmed } from "./trim.ts";

test("tracks interpolate between keys and hold outside them", () => {
  const keys = [[10, 0], [20, 5], [21, 100]] as const;
  assert.equal(sample(keys, 0), 0);
  assert.equal(sample(keys, 15), 2.5);
  assert.equal(sample(keys, 99), 100);
  assert.equal(hold([[0, "red"], [12, "green"]], 11), "red");
  assert.equal(hold([[0, "red"], [12, "green"]], 12), "green");
});

test("a track group reads one value per key, and an unknown channel is an error", () => {
  const track = new Tracks({ "box.x": [[4, 1], [6, 3]], "box.y": [[0, 7]] });
  assert.deepEqual(track.group("box", ["x", "y"], 5), { x: 2, y: 7 });
  assert.equal(track.start("box.x"), 4);
  assert.throws(() => track.at("box.z", 0), /unknown track channel/);
});

test("seeded noise repeats", () => {
  const [a, b] = [seeded(7), seeded(7)];
  assert.deepEqual(Array.from({ length: 5 }, a), Array.from({ length: 5 }, b));
});

test("every channel of every track is in order, with one value per key", () => {
  const folder = new URL("../tracks/", import.meta.url);
  for (const file of readdirSync(folder)) {
    const channels: TrackData = JSON.parse(readFileSync(new URL(file, folder), "utf8"));
    for (const [name, keys] of Object.entries(channels)) {
      let last = -Infinity;
      for (const key of keys) {
        assert.ok(key.length === 2 && key.every(Number.isFinite), `${file} ${name}: ${key}`);
        assert.ok(key[0] > last, `${file} ${name}: frame ${key[0]} comes after ${last}`);
        last = key[0];
      }
    }
  }
});

test("a nested plane maps its own units, and turns about its own origin", () => {
  const inner = within(SCREEN, 100, 50, 2);
  assert.deepEqual(toScreen(inner, 10, 10), [120, 70]);
  assert.equal(localScale(inner, [0, 0]), 2);
  const [x, y] = toScreen(rotated(inner, Math.PI / 2), 10, 0);
  assert.ok(Math.abs(x - 100) < 1e-9 && Math.abs(y - 70) < 1e-9);
  assert.deepEqual(multiply(SCREEN, inner), inner);
});

test("progress runs from 0 to 1 and stops there, and eases keep both ends", () => {
  assert.deepEqual([0, 10, 15, 20, 30].map((frame) => progress(frame, 10, 20)), [0, 0, 0.5, 1, 1]);
  for (const ease of [smooth, easeOut]) assert.deepEqual([ease(0), ease(1)], [0, 1]);
  assert.ok(easeOut(0.5) > smooth(0.5));
});

test("a line drawn on halfway stops halfway", () => {
  const points = flattened(trimmed(line([0, 0], [10, 0]), 0, 0.5));
  assert.deepEqual(points[0], [0, 0]);
  assert.ok(Math.abs(points[points.length - 1][0] - 5) < 1e-6);
});

test("SVG path data reads as the shape it draws", () => {
  assert.deepEqual(parsePath("M0 0H4V2H0Z"), rect(0, 0, 4, 2));
});
