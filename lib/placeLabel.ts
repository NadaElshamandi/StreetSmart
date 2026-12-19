// Short human name for a map point ("Atatürk Bulvarı, Kızılay") from the phone's own
// geocoder (expo-location, no API key or billing). Returns null when there's no name.
import * as Location from "expo-location";

export async function placeLabel(latitude: number, longitude: number): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
    const parts = [place?.street || place?.name, place?.district || place?.city].filter(Boolean) as string[];
    return parts.length ? [...new Set(parts)].join(", ") : null;
  } catch {
    return null;
  }
}
