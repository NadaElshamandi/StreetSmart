// Nearby landmarks for StreetSmart, from one of two providers:
//   - Geoapify Places (default): free plan, no card needed. Data from OpenStreetMap.
//     Docs: https://apidocs.geoapify.com/docs/places/
//   - Google Places API (New) Nearby Search: needs a Cloud project with billing enabled.
//     Docs: https://developers.google.com/maps/documentation/places/web-service/nearby-search
// Pick with PLACES_PROVIDER=geoapify|google. Both are mapped to the app's Landmark type.

import type { Landmark } from "@/types/type";

export type Provider = "geoapify" | "google";

export const DEFAULT_RADIUS_M = 3000;
export const MAX_RADIUS_M = 50000;
const MAX_RESULTS = 20;

export interface NearbyParams {
  latitude: number;
  longitude: number;
  radius?: number;
  languageCode?: string;
}

/** Parse and validate ?lat=&lng=&radius= query params. Returns an error string or the params. */
export function parseNearbyQuery(url: string): NearbyParams | string {
  const q = new URL(url, "http://localhost").searchParams;
  const latitude = Number(q.get("lat"));
  const longitude = Number(q.get("lng"));
  const radius = q.get("radius") === null ? DEFAULT_RADIUS_M : Number(q.get("radius"));
  if (!q.get("lat") || !q.get("lng") || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return "lat and lng are required numbers";
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return "lat/lng out of range";
  }
  if (!Number.isFinite(radius) || radius <= 0 || radius > MAX_RADIUS_M) {
    return `radius must be between 1 and ${MAX_RADIUS_M} metres`;
  }
  return { latitude, longitude, radius, languageCode: q.get("lang") ?? "en" };
}

/** Cache key: ~110 m grid, so small GPS jitter doesn't trigger a new call. */
export function cacheKey(
  { latitude, longitude, radius = DEFAULT_RADIUS_M, languageCode = "en" }: NearbyParams,
  provider: Provider = "geoapify",
) {
  return `${provider}:${latitude.toFixed(3)},${longitude.toFixed(3)},${radius},${languageCode}`;
}

const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// ------------------------------------------------------------------ Geoapify

export const GEOAPIFY_URL = "https://api.geoapify.com/v2/places";

export const GEOAPIFY_CATEGORIES = [
  "tourism.attraction",
  "tourism.sights",
  "entertainment.museum",
  "entertainment.culture.gallery",
  "heritage",
  "leisure.park",
];

export function buildGeoapifyUrl(
  { latitude, longitude, radius = DEFAULT_RADIUS_M, languageCode = "en" }: NearbyParams,
  apiKey: string,
) {
  const q = new URLSearchParams({
    categories: GEOAPIFY_CATEGORIES.join(","),
    filter: `circle:${longitude},${latitude},${radius}`, // Geoapify takes lon before lat
    bias: `proximity:${longitude},${latitude}`, // nearest first
    limit: String(MAX_RESULTS),
    lang: languageCode,
    apiKey,
  });
  return `${GEOAPIFY_URL}?${q}`;
}

/** "tourism.sights.memorial.monument" -> "Monument". Picks the most specific matching category. */
export function geoapifyCategory(categories: string[] = []): string {
  const ours = categories.filter((c) => GEOAPIFY_CATEGORIES.some((g) => c === g || c.startsWith(`${g}.`)));
  const best = [...(ours.length ? ours : categories)].sort((a, b) => b.split(".").length - a.split(".").length)[0];
  if (!best) return "Attraction";
  const last = best.split(".").pop()!;
  const names: Record<string, string> = {
    sights: "Sight", attraction: "Attraction", museum: "Museum", gallery: "Gallery",
    heritage: "Heritage Site", park: "Park", place_of_worship: "Place of Worship",
  };
  return names[last] ?? titleCase(last);
}

interface GeoapifyFeature {
  properties?: {
    place_id?: string;
    name?: string;
    formatted?: string;
    lat?: number;
    lon?: number;
    categories?: string[];
    // Original OpenStreetMap tags; may include image, wikimedia_commons, wikidata.
    datasource?: { raw?: Record<string, unknown> };
  };
}

// ------------------------------------------------------------------ place photos (Wikimedia Commons)
// OpenStreetMap often links a place to a photo on Wikimedia Commons, directly or via Wikidata.
// Free, no key. Images are CC-licensed: credit "Wikimedia Commons" in the app/README.

export const COMMONS_FILEPATH = "https://commons.wikimedia.org/wiki/Special:FilePath/";
export const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const WIKI_HEADERS = { "User-Agent": "StreetSmart/1.0 (https://github.com/NadaElshamandi/StreetSmart)" };

/** "File:Anıtkabir 01.jpg" -> a ~400px thumbnail URL (Commons redirects to the resized image). */
export function commonsThumb(file: string, width = 400) {
  const name = file.replace(/^File:/i, "").trim().replace(/ /g, "_");
  return `${COMMONS_FILEPATH}${encodeURIComponent(name)}?width=${width}`;
}

/** Photo straight from the OSM tags, if there is one. */
export function imageFromTags(raw: Record<string, unknown> = {}): string | undefined {
  const img = raw.image;
  if (typeof img === "string" && /^https:\/\//.test(img)) return img;
  if (typeof img === "string" && /^File:/i.test(img)) return commonsThumb(img);
  const commons = raw.wikimedia_commons;
  if (typeof commons === "string" && /^File:/i.test(commons)) return commonsThumb(commons);
  return undefined;
}

export function wikidataId(raw: Record<string, unknown> = {}): string | undefined {
  const q = raw.wikidata;
  return typeof q === "string" && /^Q\d+$/.test(q) ? q : undefined;
}

/** Fill image_url from Wikidata's "image" property (P18), one batched request. Never throws. */
export async function addWikidataImages(
  landmarks: Landmark[],
  qids: Map<string, string>, // landmark id -> Wikidata id
  fetchImpl: typeof fetch = fetch,
): Promise<Landmark[]> {
  const need = landmarks.filter((l) => !l.image_url && qids.has(l.id));
  if (!need.length) return landmarks;
  const ids = [...new Set(need.map((l) => qids.get(l.id)!))].slice(0, 50); // API limit: 50 ids
  try {
    const q = new URLSearchParams({ action: "wbgetentities", ids: ids.join("|"), props: "claims", format: "json" });
    const res = await fetchImpl(`${WIKIDATA_API}?${q}`, { headers: WIKI_HEADERS });
    if (!res.ok) return landmarks;
    const entities = (await res.json())?.entities ?? {};
    return landmarks.map((l) => {
      const file = entities[qids.get(l.id) ?? ""]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      return !l.image_url && typeof file === "string" ? { ...l, image_url: commonsThumb(file) } : l;
    });
  } catch {
    return landmarks;
  }
}

export function geoapifyToLandmark(f: GeoapifyFeature): Landmark | null {
  const p = f.properties ?? {};
  if (!p.place_id || !p.name || typeof p.lat !== "number" || typeof p.lon !== "number") return null;
  const category = geoapifyCategory(p.categories);
  const image_url = imageFromTags(p.datasource?.raw);
  return {
    ...(image_url ? { image_url } : {}),
    id: p.place_id,
    name: p.name,
    description: p.formatted ? `${category} · ${p.formatted}` : category,
    category,
    latitude: p.lat,
    longitude: p.lon,
    address: p.formatted ?? "",
    is_favorite: false,
  };
}

export function geoapifyToLandmarks(response: { features?: GeoapifyFeature[] }): Landmark[] {
  return (response.features ?? []).map(geoapifyToLandmark).filter((l): l is Landmark => l !== null);
}

/** Landmarks plus photos: tags first, then one Wikidata lookup for the rest. */
export async function geoapifyToLandmarksWithImages(
  response: { features?: GeoapifyFeature[] },
  fetchImpl: typeof fetch = fetch,
): Promise<Landmark[]> {
  const landmarks = geoapifyToLandmarks(response);
  const qids = new Map<string, string>();
  for (const f of response.features ?? []) {
    const id = f.properties?.place_id;
    const q = wikidataId(f.properties?.datasource?.raw);
    if (id && q) qids.set(id, q);
  }
  return addWikidataImages(landmarks, qids, fetchImpl);
}

// ------------------------------------------------------------------ Google Places (New)

export const NEARBY_SEARCH_URL = "https://places.googleapis.com/v1/places:searchNearby";

export const LANDMARK_TYPES = [
  "tourist_attraction",
  "museum",
  "historical_landmark",
  "historical_place",
  "monument",
  "cultural_landmark",
  "art_gallery",
  "park",
  "castle",
  "observation_deck",
];

// Only "Pro" fields, so each call is billed at the Nearby Search Pro rate.
export const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.primaryType",
].join(",");

export function buildNearbyBody({ latitude, longitude, radius = DEFAULT_RADIUS_M, languageCode = "en" }: NearbyParams) {
  return {
    includedTypes: LANDMARK_TYPES,
    maxResultCount: MAX_RESULTS,
    rankPreference: "POPULARITY",
    languageCode,
    locationRestriction: { circle: { center: { latitude, longitude }, radius } },
  };
}

interface GooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  primaryType?: string;
}

export function toLandmark(place: GooglePlace): Landmark | null {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  const name = place.displayName?.text;
  if (!place.id || !name || typeof lat !== "number" || typeof lng !== "number") return null;
  const category = place.primaryType ? titleCase(place.primaryType) : "Attraction";
  return {
    id: place.id,
    name,
    description: place.formattedAddress ? `${category} · ${place.formattedAddress}` : category,
    category,
    latitude: lat,
    longitude: lng,
    address: place.formattedAddress ?? "",
    is_favorite: false,
  };
}

export function toLandmarks(response: { places?: GooglePlace[] }): Landmark[] {
  return (response.places ?? []).map(toLandmark).filter((l): l is Landmark => l !== null);
}

// ------------------------------------------------------------------ request handler
// Kept here (not in the route file) so it can be unit-tested with plain `node --test`.

export interface NearbyConfig {
  provider?: string;
  geoapifyKey?: string;
  googleKey?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; data: Landmark[] }>();

export function clearNearbyCache() {
  cache.clear();
}

/** Pull a readable reason out of an error body from either provider. */
function errorReason(body: string): string {
  try {
    const j = JSON.parse(body);
    if (j?.error && typeof j.error === "object") {
      return [j.error.status, j.error.message].filter(Boolean).join(": "); // Google
    }
    return [j?.error, j?.message].filter((x) => typeof x === "string").join(": "); // Geoapify
  } catch {
    return "";
  }
}

export async function handleNearby(
  url: string,
  config: NearbyConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  const params = parseNearbyQuery(url);
  if (typeof params === "string") {
    return Response.json({ error: params }, { status: 400 });
  }

  const provider: Provider = config.provider === "google" ? "google" : "geoapify";
  const apiKey = provider === "google" ? config.googleKey : config.geoapifyKey;
  if (!apiKey) {
    const name = provider === "google" ? "GOOGLE_PLACES_API_KEY" : "GEOAPIFY_API_KEY";
    return Response.json({ error: `Server is missing ${name}` }, { status: 500 });
  }

  const key = cacheKey(params, provider);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return Response.json({ data: hit.data, cached: true, provider });
  }

  try {
    const res =
      provider === "google"
        ? await fetchImpl(NEARBY_SEARCH_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": FIELD_MASK,
            },
            body: JSON.stringify(buildNearbyBody(params)),
          })
        : await fetchImpl(buildGeoapifyUrl(params, apiKey));

    if (!res.ok) {
      const detail = await res.text();
      console.error(`${provider} places error`, res.status, detail);
      const reason = errorReason(detail);
      const label = provider === "google" ? "Places API" : "Geoapify";
      return Response.json(
        { error: `${label} returned ${res.status}${reason ? ` (${reason})` : ""}` },
        { status: 502 },
      );
    }
    const json = await res.json();
    const data = provider === "google" ? toLandmarks(json) : await geoapifyToLandmarksWithImages(json, fetchImpl);
    cache.set(key, { at: Date.now(), data });
    return Response.json({ data, cached: false, provider });
  } catch (error) {
    console.error(error);
    return Response.json({ error: `Could not reach the ${provider} places API` }, { status: 502 });
  }
}
