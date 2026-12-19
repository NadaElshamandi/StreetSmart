import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View, StyleSheet } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";


import { icons } from "@/constants";
import { DARK_MAP_STYLE, useTheme } from "@/constants/theme";
import {
  calculateRegion,
  generateMarkersFromLandmarks,
} from "@/lib/map";
import { useLandmarkStore, useLocationStore, useNearbyStore, useRouteStore } from "@/store";
import { Landmark, LandmarkMarkerData } from "@/types/type";

// showRoute: draw the walking/driving route (Directions screen only).
// Map pins are PNG images (assets/images/pins, @2x/@3x). Android snapshots custom marker
// views into a bitmap and clips them, so images are the reliable way to get a full pin.
const PINS = {
  light: {
    brand: require("@/assets/images/pins/pin-brand-light.png"),
    primary: require("@/assets/images/pins/pin-primary-light.png"),
    danger: require("@/assets/images/pins/pin-danger-light.png"),
  },
  dark: {
    brand: require("@/assets/images/pins/pin-brand-dark.png"),
    primary: require("@/assets/images/pins/pin-primary-dark.png"),
    danger: require("@/assets/images/pins/pin-danger-dark.png"),
  },
};
const PIN_ANCHOR = { x: 0.5, y: 0.98 }; // the tip
const SPOT = {
  light: require("@/assets/images/pins/spot-light.png"),
  dark: require("@/assets/images/pins/spot-dark.png"),
};

type Coord = { latitude: number; longitude: number };

// onLongPress: home tab only; explores the pressed spot. exploreCenter: that spot, drawn as a ring.
const Map = ({
  showRoute = false,
  onLongPress,
  exploreCenter,
  onMarkerPress,
}: {
  showRoute?: boolean;
  onLongPress?: (coord: Coord) => void;
  exploreCenter?: Coord | null;
  onMarkerPress?: (marker: LandmarkMarkerData) => void;
}) => {
  const { colors, isDark } = useTheme();
  const pins = isDark ? PINS.dark : PINS.light;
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

  // Move to the explored spot (keeps the current zoom); back to the user when it's cleared.
  const canExplore = !!onLongPress; // a boolean, so a new callback each render doesn't re-centre the map
  useEffect(() => {
    if (!canExplore || (showRoute && route)) return; // with a route, fitToCoordinates frames the map
    const target = exploreCenter ?? (userLatitude && userLongitude ? { latitude: userLatitude, longitude: userLongitude } : null);
    if (target) mapRef.current?.animateCamera({ center: target }, { duration: 400 });
  }, [exploreCenter, canExplore, userLatitude, userLongitude, showRoute, route]);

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
        onLongPress={onLongPress ? (e) => onLongPress(e.nativeEvent.coordinate) : undefined}
      >
        {exploreCenter && (
          <Marker
            key="explore-center"
            coordinate={exploreCenter}
            anchor={{ x: 0.5, y: 0.5 }}
            image={isDark ? SPOT.dark : SPOT.light}
            title="Exploring here"
            zIndex={-1}
          />
        )}
        {/* Nearby pins are hidden on the route screen so only start, route and destination show */}
        {!showRoute && markers.map((marker, index) => (
          <Marker
            key={marker.id}
            coordinate={{
              latitude: marker.latitude,
              longitude: marker.longitude,
            }}
            title={marker.title}
            description={marker.description}
            anchor={PIN_ANCHOR}
            image={pins[selectedLandmark === marker.id ? "primary" : "brand"]}
            onPress={onMarkerPress ? () => onMarkerPress(marker) : undefined}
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
              anchor={PIN_ANCHOR}
              image={pins.danger} // same size as the others; red = destination
            />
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