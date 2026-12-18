// Run: npm run test:api
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRouteQuery, buildRoutingUrl, toRoute, formatRoute, handleRoute } from "../lib/directions.ts";

test("parses from/to/mode and rejects bad input", () => {
  assert.deepEqual(parseRouteQuery("/route?from=39.9,32.8&to=39.92,32.85"),
    { from: { latitude: 39.9, longitude: 32.8 }, to: { latitude: 39.92, longitude: 32.85 }, mode: "walk" });
  assert.equal(parseRouteQuery("/route?from=39.9,32.8&to=39.92,32.85&mode=drive").mode, "drive");
  for (const qs of ["?from=39.9&to=1,2", "?from=a,b&to=1,2", "?from=1,2", "?from=1,2&to=3,4&mode=fly", "?from=95,1&to=1,1"]) {
    assert.equal(typeof parseRouteQuery(`/route${qs}`), "string", qs);
  }
});

test("routing URL uses lat,lon waypoints joined by |", () => {
  const u = new URL(buildRoutingUrl({ from: { latitude: 1, longitude: 2 }, to: { latitude: 3, longitude: 4 }, mode: "walk" }, "k"));
  assert.equal(u.searchParams.get("waypoints"), "1,2|3,4");
  assert.equal(u.searchParams.get("mode"), "walk");
});

test("converts MultiLineString [lon,lat] to map coordinates", () => {
  const r = toRoute({ features: [{ geometry: { type: "MultiLineString", coordinates: [[[32.8, 39.9], [32.81, 39.91]], [[32.82, 39.92]]] },
    properties: { distance: 1234, time: 900 } }] }, "walk");
  assert.deepEqual(r.coordinates[0], { latitude: 39.9, longitude: 32.8 });
  assert.equal(r.coordinates.length, 3);
  assert.equal(r.distanceMeters, 1234);
  assert.equal(r.durationSeconds, 900);
});

test("handles LineString and empty results", () => {
  assert.equal(toRoute({ features: [{ geometry: { type: "LineString", coordinates: [[1, 2], [3, 4]] }, properties: {} }] }, "drive").coordinates.length, 2);
  assert.equal(toRoute({ features: [] }, "walk"), null);
});

test("formats distance and time", () => {
  assert.equal(formatRoute({ distanceMeters: 850, durationSeconds: 600 }), "850 m · 10 min");
  assert.equal(formatRoute({ distanceMeters: 12345, durationSeconds: 4500 }), "12.3 km · 1 h 15 min");
});

test("handler: 400, 500, 502 with reason, 404, and success", async () => {
  const ok = async () => new Response(JSON.stringify({ features: [{ geometry: { type: "LineString", coordinates: [[1, 2], [3, 4]] }, properties: { distance: 10, time: 60 } }] }));
  assert.equal((await handleRoute("/route?from=x", "k", ok)).status, 400);
  assert.equal((await handleRoute("/route?from=1,2&to=3,4", undefined, ok)).status, 500);
  const bad = await handleRoute("/route?from=1,2&to=3,4", "k", async () => new Response(JSON.stringify({ statusCode: 401, error: "Unauthorized", message: "Invalid apiKey" }), { status: 401 }));
  assert.match((await bad.json()).error, /Routing returned 401 \(Unauthorized: Invalid apiKey\)/);
  assert.equal((await handleRoute("/route?from=1,2&to=3,4", "k", async () => new Response(JSON.stringify({ features: [] })))).status, 404);
  const good = await (await handleRoute("/route?from=1,2&to=3,4", "k", ok)).json();
  assert.equal(good.data.coordinates.length, 2);
});
