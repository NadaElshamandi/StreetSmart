// Run: npm run test:api
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAutocompleteQuery, buildAutocompleteUrl, toSuggestions, handleAutocomplete } from "../lib/autocomplete.ts";

test("parses text and optional location bias", () => {
  assert.deepEqual(parseAutocompleteQuery("/a?text=%20anit%20&lat=39.9&lng=32.8"),
    { text: "anit", near: { latitude: 39.9, longitude: 32.8 }, lang: "en" });
  assert.equal(parseAutocompleteQuery("/a?text=anit").near, undefined);
  assert.equal(parseAutocompleteQuery("/a?text=anit&lat=999&lng=1").near, undefined);
  assert.equal(typeof parseAutocompleteQuery("/a?text=a"), "string");
  assert.equal(typeof parseAutocompleteQuery("/a"), "string");
});

test("URL asks for JSON and biases by lon,lat", () => {
  const u = new URL(buildAutocompleteUrl({ text: "kızılay", near: { latitude: 39.92, longitude: 32.85 }, lang: "en" }, "k"));
  assert.equal(u.searchParams.get("text"), "kızılay");
  assert.equal(u.searchParams.get("format"), "json");
  assert.equal(u.searchParams.get("bias"), "proximity:32.85,39.92");
  assert.equal(new URL(buildAutocompleteUrl({ text: "x y", lang: "en" }, "k")).searchParams.get("bias"), null);
});

test("maps results (json or geojson), skips bad rows and duplicates", () => {
  const rows = [
    { place_id: "a", name: "Anıtkabir", address_line2: "Çankaya, Ankara", formatted: "Anıtkabir, Çankaya, Ankara", lat: 39.925, lon: 32.837 },
    { place_id: "a", name: "dup", lat: 1, lon: 1 },
    { place_id: "b", address_line1: "Atatürk Blv 1", address_line2: "Ankara", lat: 39.9, lon: 32.8 },
    { place_id: "c", name: "no coords" },
  ];
  const s = toSuggestions({ results: rows });
  assert.deepEqual(s.map((x) => x.id), ["a", "b"]);
  assert.equal(s[0].title, "Anıtkabir");
  assert.equal(s[0].subtitle, "Çankaya, Ankara");
  assert.equal(s[0].address, "Anıtkabir, Çankaya, Ankara");
  assert.equal(s[1].title, "Atatürk Blv 1");
  assert.equal(s[1].address, "Atatürk Blv 1, Ankara");
  assert.equal(toSuggestions({ features: rows.map((p) => ({ properties: p })) }).length, 2);
  assert.deepEqual(toSuggestions({}), []);
});

test("handler: 400, 500, 502 with reason, success", async () => {
  const ok = async () => new Response(JSON.stringify({ results: [{ place_id: "a", name: "A", lat: 1, lon: 2 }] }));
  assert.equal((await handleAutocomplete("/a?text=x", "k", ok)).status, 400);
  assert.equal((await handleAutocomplete("/a?text=xy", undefined, ok)).status, 500);
  const bad = await handleAutocomplete("/a?text=xy", "k", async () => new Response(JSON.stringify({ error: "Unauthorized", message: "Invalid apiKey" }), { status: 401 }));
  assert.match((await bad.json()).error, /Search returned 401 \(Unauthorized: Invalid apiKey\)/);
  assert.equal((await (await handleAutocomplete("/a?text=xy", "k", ok)).json()).data[0].title, "A");
});
