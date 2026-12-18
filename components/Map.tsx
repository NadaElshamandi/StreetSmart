import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View, StyleSheet } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";

import { Ionicons } from "@expo/vector-icons";

import { icons } from "@/constants";
import { DARK_MAP_STYLE, useTheme } from "@/constants/theme";
import {
  calculateRegion,
  generateMarkersFromLandmarks,
} from "@/lib/map";
import { useLandmarkStore, useLocationStore, useNearbyStore, useRouteStore } from "@/store";
import { Landmark, LandmarkMarkerData } from "@/types/type";

// showRoute: draw the walking/driving route (Directions screen only).
// Map pin in the StreetSmart logo blue (custom view, so the exact colour shows on Android too).
const Pin = ({ color, size = 34 }: { color: string; size?: number }) => (
  <View style={{ alignItems: "center", justifyContent: "flex-end", width: size, height: size }}>
    <View style={{ position: "absolute", top: size * 0.18, width: size * 0.38, height: size * 0.38, borderRadius: size, backgroundColor: "white" }} />
    <Ionicons name="location" size={size} color={color} />
  </View>
);

const Map = ({ showRoute = false }: { showRoute?: boolean }) => {
  const { colors, isDark } = useTheme();
  // Custom marker views are snapshotted on Android; keep re-rendering briefly so the icon font is in the snapshot.
  const [tracksViews, setTracksViews] = useState(true);
  const {
    userLongitude,
    userLatitude,
    destinationLatitude,
    destinationLongitude,
  } = useLocationStore();
  const { selectedLandmark, setLandmarks } = useLandmarkStore();

  // Live landmarks, loaded by the home screen into the shared store.
  // Loading and errors are shown in the home list; the map stays visible meanwhile.
  const { landmarks } = useNearbyStore();

  const [markers, setMarkers] = useState<LandmarkMarkerData[]>([]);
  const route = useRouteStore((s) => s.route);
  const mapRef = useRef<MapView>(null);

  // Zoom the map to fit the whole route once it arrives.
  useEffect(() => {
    if (showRoute && route?.coordinates.length) {
      mapRef.current?.fitToCoordinates(route.coordinates, {
        edgePadding: { top: 80, right: 60, bottom: 260, left: 60 },
        animated: true,
      });
    }
  }, [showRoute, route]);

  useEffect(() => {
    if (Array.isArray(landmarks)) {
      const newMarkers = generateMarkersFromLandmarks({
        data: landmarks,
      });

      setMarkers(newMarkers);
      setLandmarks(newMarkers);
      setTracksViews(true);
      const t = setTimeout(() => setTracksViews(false), 800);
      return () => clearTimeout(t);
    }
  }, [landmarks, setLandmarks]);

  const region = calculateRegion({
    userLatitude,
    userLongitude,
    destinationLatitude,
    destinationLongitude,
  });


  return (
    <View style={styles.container}>
      <MapView
        // initialRegion is only read on mount, so remount once the real location arrives
        // (otherwise the map stays on the fallback region).
        key={userLatitude && userLongitude ? `${userLatitude.toFixed(3)},${userLongitude.toFixed(3)}` : "no-location"}
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        mapType="standard"
        showsPointsOfInterest={false}
        initialRegion={region}
        showsUserLocation={true}
        userInterfaceStyle={isDark ? "dark" : "light"}
        customMapStyle={isDark ? DARK_MAP_STYLE : []}
        toolbarEnabled={false}
      >
        {markers.map((marker, index) => (
          <Marker
            key={marker.id}
            coordinate={{
              latitude: marker.latitude,
              longitude: marker.longitude,
            }}
            title={marker.title}
            description={marker.description}
            anchor={{ x: 0.5, y: 1 }}
            tracksViewChanges={tracksViews}
          >
            <Pin color={selectedLandmark === marker.id ? colors.primary : colors.brand} />
          </Marker>
        ))}

        {destinationLatitude && destinationLongitude && (
          <>
            <Marker
              key="destination"
              coordinate={{
                latitude: destinationLatitude,
                longitude: destinationLongitude,
              }}
              title="Destination"
              anchor={{ x: 0.5, y: 1 }}
              tracksViewChanges={tracksViews}
            >
              <Pin color={colors.brand} size={46} />
            </Marker>
            {showRoute && route && (
              <Polyline coordinates={route.coordinates} strokeColor={colors.primary} strokeWidth={4} />
            )}
          </>
        )}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});

export default Map;