// Long-press handling for the full-screen maps (Find Directions, Directions):
// the pressed spot becomes the route's start AND the centre for nearby places,
// and tapping a nearby pin makes it the destination.
import { Vibration } from "react-native";

import { placeLabel } from "@/lib/placeLabel";
import { useLocationStore, useNearbyStore } from "@/store";
import { LandmarkMarkerData } from "@/types/type";

export function useMapExplore() {
  const { originLatitude, originLongitude, setOrigin, setDestinationLocation } = useLocationStore();
  const setCenter = useNearbyStore((s) => s.setCenter);

  const onLongPress = async ({ latitude, longitude }: { latitude: number; longitude: number }) => {
    Vibration.vibrate(20);
    setOrigin({ latitude, longitude, address: "Pinned spot" });
    setCenter({ latitude, longitude });
    const label = await placeLabel(latitude, longitude);
    // Only rename if the user hasn't long-pressed somewhere else meanwhile.
    if (label && useLocationStore.getState().originLatitude === latitude) {
      setOrigin({ latitude, longitude, address: label });
      setCenter({ latitude, longitude, label });
    }
  };

  const onMarkerPress = (m: LandmarkMarkerData) =>
    setDestinationLocation({ latitude: m.latitude, longitude: m.longitude, address: m.address || m.name });

  // Back to starting from the user's real location (and places around them).
  const startFromMe = () => {
    setOrigin(null);
    setCenter(null);
  };

  const origin = originLatitude && originLongitude ? { latitude: originLatitude, longitude: originLongitude } : null;
  return { onLongPress, onMarkerPress, startFromMe, origin };
}
