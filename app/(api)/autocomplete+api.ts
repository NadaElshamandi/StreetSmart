// GET /(api)/autocomplete?text=...&lat=..&lng=..
// Place search suggestions from Geoapify; logic in lib/autocomplete.ts (unit-tested).

import { handleAutocomplete } from "@/lib/autocomplete";

export async function GET(request: Request) {
  return handleAutocomplete(request.url, process.env.GEOAPIFY_API_KEY ?? process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY);
}
