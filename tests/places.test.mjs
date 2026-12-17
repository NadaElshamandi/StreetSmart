// Run: npm run test:api  (needs Node 22.6+; the flag lets Node load the TypeScript file)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseNearbyQuery, cacheKey, buildGeoapifyUrl, geoapifyCategory, geoapifyToLandmark, geoapifyToLandmarks,
  buildNearbyBody, toLandmark, toLandmarks, FIELD_MASK,
} from "../lib/places.ts";

test("parses valid query with default radius", () => {
  assert.deepEqual(parseNearbyQuery("/landmarks?lat=39.92&lng=32.85"),
    { latitude: 39.92, longitude: 32.85, radius: 3000, languageCode: "en" });
});

test("rejects missing, non-numeric and out-of-range params", () => {
  for (const qs of ["?lat=39.9", "?lat=abc&lng=32", "?lat=95&lng=32", "?lat=39&lng=32&radius=60000", "?lat=39&lng=32&radius=0"]) {
    assert.equal(typeof parseNearbyQuery(`/landmarks${qs}`), "string", qs);
  }
});

test("cache key ignores tiny GPS jitter and separates providers", () => {
  assert.equal(cacheKey({ latitude: 39.92011, longitude: 32.85402 }), cacheKey({ latitude: 39.92019, longitude: 32.85398 }));
  assert.notEqual(cacheKey({ latitude: 1, longitude: 1 }, "google"), cacheKey({ latitude: 1, longitude: 1 }, "geoapify"));
});

test("Geoapify URL puts longitude first and limits to 20", () => {
  const u = new URL(buildGeoapifyUrl({ latitude: 39.925, longitude: 32.837, radius: 500 }, "k"));
  assert.equal(u.searchParams.get("filter"), "circle:32.837,39.925,500");
  assert.equal(u.searchParams.get("bias"), "proximity:32.837,39.925");
  assert.equal(u.searchParams.get("limit"), "20");
  assert.ok(u.searchParams.get("categories").includes("tourism.sights"));
});

test("Geoapify category picks the most specific relevant one", () => {
  assert.equal(geoapifyCategory(["tourism", "tourism.sights", "tourism.sights.memorial.monument"]), "Monument");
  assert.equal(geoapifyCategory(["entertainment", "entertainment.museum"]), "Museum");
  assert.equal(geoapifyCategory([]), "Attraction");
});

test("maps a Geoapify feature to a Landmark", () => {
  assert.deepEqual(geoapifyToLandmark({ properties: {
    place_id: "g1", name: "Anıtkabir", formatted: "Ankara, Türkiye", lat: 39.925, lon: 32.837,
    categories: ["tourism.sights.memorial.tomb"],
  } }), {
    id: "g1", name: "Anıtkabir", description: "Tomb · Ankara, Türkiye", category: "Tomb",
    latitude: 39.925, longitude: 32.837, address: "Ankara, Türkiye", is_favorite: false,
  });
});

test("drops Geoapify features without id, name or coordinates", () => {
  const out = geoapifyToLandmarks({ features: [
    { properties: { place_id: "a", name: "A", lat: 1, lon: 2 } },
    { properties: { place_id: "b", lat: 1, lon: 2 } },
    { properties: { name: "C", lat: 1, lon: 2 } },
    { properties: { place_id: "d", name: "D" } },
    {},
  ] });
  assert.deepEqual(out.map((l) => l.id), ["a"]);
  assert.deepEqual(geoapifyToLandmarks({}), []);
});

test("Google: body uses a circle restriction; field mask stays on Pro fields", () => {
  const b = buildNearbyBody({ latitude: 1, longitude: 2, radius: 500 });
  assert.equal(b.maxResultCount, 20);
  assert.deepEqual(b.locationRestriction.circle, { center: { latitude: 1, longitude: 2 }, radius: 500 });
  for (const f of ["rating", "regularOpeningHours", "editorialSummary"]) assert.ok(!FIELD_MASK.includes(f));
});

test("Google: maps a result and drops incomplete ones", () => {
  assert.equal(toLandmark({ id: "x", displayName: { text: "X" }, location: { latitude: 1, longitude: 2 },
    primaryType: "historical_landmark" }).category, "Historical Landmark");
  assert.deepEqual(toLandmarks({ places: [{ id: "y" }] }), []);
});
