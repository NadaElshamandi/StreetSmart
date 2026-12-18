// Place search suggestions from Geoapify Address Autocomplete (free plan, no card needed).
// Docs: https://apidocs.geoapify.com/docs/geocoding/address-autocomplete/
// Replaces react-native-google-places-autocomplete, which needs Google billing.

export const GEOAPIFY_AUTOCOMPLETE_URL = "https://api.geoapify.com/v1/geocode/autocomplete";
export const MIN_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 6;

export interface Suggestion {
  id: string;
  title: string; // e.g. "Anıtkabir"
  subtitle: string; // e.g. "Anıttepe, Çankaya, Ankara, Türkiye"
  address: string; // full one-line address
  latitude: number;
  longitude: number;
}

export interface AutocompleteQuery {
  text: string;
  near?: { latitude: number; longitude: number };
  lang: string;
}

/** Parse ?text=...&lat=&lng=&lang=. Returns an error string or the query. */
export function parseAutocompleteQuery(url: string): AutocompleteQuery | string {
  const q = new URL(url, "http://localhost").searchParams;
  const text = (q.get("text") ?? "").trim();
  if (text.length < MIN_QUERY_LENGTH) return `text must be at least ${MIN_QUERY_LENGTH} characters`;
  if (text.length > 200) return "text is too long";
  const lat = Number(q.get("lat"));
  const lng = Number(q.get("lng"));
  const near =
    q.get("lat") && q.get("lng") && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? { latitude: lat, longitude: lng }
      : undefined;
  return { text, near, lang: q.get("lang") ?? "en" };
}

export function buildAutocompleteUrl({ text, near, lang }: AutocompleteQuery, apiKey: string) {
  const q = new URLSearchParams({ text, format: "json", limit: String(MAX_SUGGESTIONS), lang, apiKey });
  // Rank results near the user first, without excluding others.
  if (near) q.set("bias", `proximity:${near.longitude},${near.latitude}`);
  return `${GEOAPIFY_AUTOCOMPLETE_URL}?${q}`;
}

interface GeoapifyResult {
  place_id?: string;
  name?: string;
  formatted?: string;
  address_line1?: string;
  address_line2?: string;
  lat?: number;
  lon?: number;
}

/** Accepts format=json ({results: [...]}) or GeoJSON ({features: [{properties}]}). */
export function toSuggestions(json: any): Suggestion[] {
  const rows: GeoapifyResult[] = Array.isArray(json?.results)
    ? json.results
    : Array.isArray(json?.features)
      ? json.features.map((f: any) => f?.properties ?? {})
      : [];
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  for (const r of rows) {
    if (typeof r.lat !== "number" || typeof r.lon !== "number") continue;
    const address = r.formatted ?? [r.address_line1, r.address_line2].filter(Boolean).join(", ");
    const title = r.name ?? r.address_line1 ?? address;
    if (!title) continue;
    const id = r.place_id ?? `${r.lat.toFixed(5)},${r.lon.toFixed(5)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      title,
      subtitle: r.address_line2 ?? (address !== title ? address : ""),
      address: address || title,
      latitude: r.lat,
      longitude: r.lon,
    });
  }
  return out;
}

export async function handleAutocomplete(url: string, apiKey: string | undefined, fetchImpl: typeof fetch = fetch) {
  const query = parseAutocompleteQuery(url);
  if (typeof query === "string") return Response.json({ error: query }, { status: 400 });
  if (!apiKey) return Response.json({ error: "Server is missing GEOAPIFY_API_KEY" }, { status: 500 });
  try {
    const res = await fetchImpl(buildAutocompleteUrl(query, apiKey));
    if (!res.ok) {
      const body = await res.text();
      console.error("Geoapify autocomplete error", res.status, body);
      let reason = "";
      try {
        const j = JSON.parse(body);
        reason = [j.error, j.message].filter((x: unknown) => typeof x === "string").join(": ");
      } catch {}
      return Response.json({ error: `Search returned ${res.status}${reason ? ` (${reason})` : ""}` }, { status: 502 });
    }
    return Response.json({ data: toSuggestions(await res.json()) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Could not reach the search service" }, { status: 502 });
  }
}
