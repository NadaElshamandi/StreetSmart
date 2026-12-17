// GET /(api)/landmarks?lat=..&lng=..&radius=..
// Looks up nearby landmarks on the server, so provider keys and logic stay out of the app.
// Provider: PLACES_PROVIDER=geoapify (default, no billing needed) or google (needs billing).
// The logic lives in lib/places.ts (handleNearby) so it can be unit-tested.

import { handleNearby } from "@/lib/places";

export async function GET(request: Request) {
  return handleNearby(request.url, {
    provider: process.env.PLACES_PROVIDER,
    // A server-only key is better; falls back to the key the app already uses for static maps.
    geoapifyKey: process.env.GEOAPIFY_API_KEY ?? process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY,
    googleKey: process.env.GOOGLE_PLACES_API_KEY,
  });
}
