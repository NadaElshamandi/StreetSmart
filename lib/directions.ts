// Turn-by-turn route between two points, from Geoapify Routing (free plan, no card needed).
// Docs: https://apidocs.geoapify.com/docs/routing/
// Replaces react-native-maps-directions, which needs the Google Directions API (and billing).

export type TravelMode = "walk" | "drive";
export const TRAVEL_MODES: TravelMode[] = ["walk", "drive"];
export const GEOAPIFY_ROUTING_URL = "https://api.geoapify.com/v1/routing";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface RouteResult {
  coordinates: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
  mode: TravelMode;
}

export interface RouteQuery {
  from: LatLng;
  to: LatLng;
  mode: TravelMode;
}

const parsePoint = (s: string | null): LatLng | null => {
  if (!s) return null;
  const [lat, lng] = s.split(",").map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { latitude: lat, longitude: lng };
};

/** Parse ?from=lat,lng&to=lat,lng&mode=walk|drive. Returns an error string or the query. */
export function parseRouteQuery(url: string): RouteQuery | string {
  const q = new URL(url, "http://localhost").searchParams;
  const from = parsePoint(q.get("from"));
  const to = parsePoint(q.get("to"));
  if (!from || !to) return "from and to must be lat,lng pairs";
  const mode = (q.get("mode") ?? "walk") as TravelMode;
  if (!TRAVEL_MODES.includes(mode)) return `mode must be one of ${TRAVEL_MODES.join(", ")}`;
  return { from, to, mode };
}

export function buildRoutingUrl({ from, to, mode }: RouteQuery, apiKey: string) {
  const q = new URLSearchParams({
    waypoints: `${from.latitude},${from.longitude}|${to.latitude},${to.longitude}`, // lat,lon order
    mode,
    apiKey,
  });
  return `${GEOAPIFY_ROUTING_URL}?${q}`;
}

type Position = [number, number]; // GeoJSON: [lon, lat]

/** Convert the first route feature to map coordinates. Handles LineString and MultiLineString. */
export function toRoute(json: any, mode: TravelMode): RouteResult | null {
  const f = json?.features?.[0];
  const g = f?.geometry;
  if (!g) return null;
  const lines: Position[][] =
    g.type === "MultiLineString" ? g.coordinates : g.type === "LineString" ? [g.coordinates] : [];
  const coordinates = lines.flat().map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  if (coordinates.length < 2) return null;
  return {
    coordinates,
    distanceMeters: Number(f.properties?.distance ?? 0),
    durationSeconds: Number(f.properties?.time ?? 0),
    mode,
  };
}

/** "1.2 km · 15 min" style summary for the UI. */
export function formatRoute(r: Pick<RouteResult, "distanceMeters" | "durationSeconds">) {
  const d = r.distanceMeters < 1000 ? `${Math.round(r.distanceMeters)} m` : `${(r.distanceMeters / 1000).toFixed(1)} km`;
  const mins = Math.max(1, Math.round(r.durationSeconds / 60));
  const t = mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60} min`;
  return `${d} · ${t}`;
}

export async function handleRoute(url: string, apiKey: string | undefined, fetchImpl: typeof fetch = fetch) {
  const query = parseRouteQuery(url);
  if (typeof query === "string") return Response.json({ error: query }, { status: 400 });
  if (!apiKey) return Response.json({ error: "Server is missing GEOAPIFY_API_KEY" }, { status: 500 });
  try {
    const res = await fetchImpl(buildRoutingUrl(query, apiKey));
    if (!res.ok) {
      const body = await res.text();
      console.error("Geoapify routing error", res.status, body);
      let reason = "";
      try {
        const j = JSON.parse(body);
        reason = [j.error, j.message].filter((x: unknown) => typeof x === "string").join(": ");
      } catch {}
      return Response.json({ error: `Routing returned ${res.status}${reason ? ` (${reason})` : ""}` }, { status: 502 });
    }
    const route = toRoute(await res.json(), query.mode);
    if (!route) return Response.json({ error: "No route found between these points" }, { status: 404 });
    return Response.json({ data: route });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Could not reach the routing service" }, { status: 502 });
  }
}
