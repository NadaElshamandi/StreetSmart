// GET /(api)/route?from=lat,lng&to=lat,lng&mode=walk|drive
// Walking or driving route from Geoapify Routing; logic in lib/directions.ts (unit-tested).

import { handleRoute } from "@/lib/directions";

export async function GET(request: Request) {
  return handleRoute(request.url, process.env.GEOAPIFY_API_KEY ?? process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY);
}
