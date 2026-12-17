// Tests the handler behind app/(api)/landmarks+api.ts. Run: npm run test:api
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { handleNearby, clearNearbyCache } from "../lib/places.ts";

const geoBody = { features: [{ properties: { place_id: "p1", name: "Anıtkabir", formatted: "Ankara",
  lat: 39.925, lon: 32.837, categories: ["tourism.sights.memorial.tomb"] } }] };
const googleBody = { places: [{ id: "g1", displayName: { text: "Kocatepe Mosque" }, formattedAddress: "Ankara",
  location: { latitude: 39.916, longitude: 32.86 }, primaryType: "mosque" }] };

let calls;
const json = (body, status = 200) => async (url, init) => { calls.push({ url: String(url), init }); return new Response(JSON.stringify(body), { status }); };
const geo = { geoapifyKey: "geo-key" };
const get = (qs, config, f) => handleNearby(`http://localhost/landmarks${qs}`, config, f);

beforeEach(() => { calls = []; clearNearbyCache(); });

test("400 on bad params", async () => {
  assert.equal((await get("?lat=abc&lng=1", geo, json(geoBody))).status, 400);
});

test("500 names the missing key for each provider", async () => {
  assert.match((await (await get("?lat=1&lng=1", {}, json(geoBody))).json()).error, /GEOAPIFY_API_KEY/);
  assert.match((await (await get("?lat=1&lng=1", { provider: "google" }, json(googleBody))).json()).error, /GOOGLE_PLACES_API_KEY/);
});

test("Geoapify is the default; returns landmarks, then serves the area from cache", async () => {
  const f = json(geoBody);
  const b1 = await (await get("?lat=39.92&lng=32.85", geo, f)).json();
  assert.equal(b1.provider, "geoapify");
  assert.equal(b1.data[0].name, "Anıtkabir");
  assert.ok(calls[0].url.startsWith("https://api.geoapify.com/v2/places?"));
  assert.ok(calls[0].url.includes("apiKey=geo-key"));
  const b2 = await (await get("?lat=39.92001&lng=32.85001", geo, f)).json();
  assert.equal(b2.cached, true);
  assert.equal(calls.length, 1);
});

test("Google provider sends key and field mask headers", async () => {
  const b = await (await get("?lat=39.92&lng=32.85", { provider: "google", googleKey: "g-key" }, json(googleBody))).json();
  assert.equal(b.data[0].name, "Kocatepe Mosque");
  assert.equal(calls[0].init.headers["X-Goog-Api-Key"], "g-key");
  assert.ok(calls[0].init.headers["X-Goog-FieldMask"].includes("places.id"));
});

test("passes each provider's error reason through as a 502", async () => {
  const g = await get("?lat=2&lng=2", { provider: "google", googleKey: "k" },
    json({ error: { status: "PERMISSION_DENIED", message: "The caller does not have permission" } }, 403));
  assert.equal(g.status, 502);
  assert.match((await g.json()).error, /403 \(PERMISSION_DENIED: The caller does not have permission\)/);
  const a = await get("?lat=3&lng=3", geo, json({ statusCode: 401, error: "Unauthorized", message: "Invalid apiKey" }, 401));
  assert.match((await a.json()).error, /Geoapify returned 401 \(Unauthorized: Invalid apiKey\)/);
});

test("502 when the provider can't be reached", async () => {
  const r = await get("?lat=4&lng=4", geo, async () => { throw new Error("offline"); });
  assert.equal(r.status, 502);
});
