import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceMeters, formatDistance } from "../lib/geo.ts";

test("distance: Anıtkabir to Kızılay is about 1.5 km", () => {
  const d = distanceMeters({ latitude: 39.9250, longitude: 32.8369 }, { latitude: 39.9208, longitude: 32.8541 });
  assert.ok(d > 1300 && d < 1700, String(d));
  assert.equal(distanceMeters({ latitude: 1, longitude: 1 }, { latitude: 1, longitude: 1 }), 0);
});

test("formats metres and kilometres", () => {
  assert.equal(formatDistance(4), "10 m");
  assert.equal(formatDistance(347), "350 m");
  assert.equal(formatDistance(1530), "1.5 km");
  assert.equal(formatDistance(23456), "23 km");
  assert.equal(formatDistance(NaN), "");
});
