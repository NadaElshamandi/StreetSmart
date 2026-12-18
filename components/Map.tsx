import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View, StyleSheet } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";

import { icons } from "@/constants";
import {
  calculateRegion,
  generateMarkersFromLandmarks,
} from "@/lib/map";
import { useLandmarkStore, useLocationStore, useNearbyStore, useRouteStore } from "@/store";
import { Landmark, LandmarkMarkerData } from "@/types/type";

// showRoute: draw the walking/driving route (Directions screen only).
const Map = ({ showRoute = false }: { showRoute?: boolean }) => {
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
    }
  }, [landmarks, setLandmarks]);

  const region = calculateRegion({
    userLatitude,
    userLongitude,
    destinationLatitude,
    destinationLongitude,
  });

  // Debug logging
  console.log("Map component rendering with:", {
    userLatitude,
    userLongitude,
    region,
    markersCount: markers.length,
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
        userInterfaceStyle="light"
        onMapReady={() => console.log("Map is ready!")}
        onRegionChange={(region) => console.log("Region changed:", region)}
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
            pinColor={selectedLandmark === marker.id ? "red" : "blue"}
          />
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
              pinColor="red"
            />
            {showRoute && route && (
              <Polyline coordinates={route.coordinates} strokeColor="#0286FF" strokeWidth={4} />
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