import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Text, TouchableOpacity, Vibration, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/components/EmptyState";
import LandmarkCard from "@/components/LandmarkCard";
import Map from "@/components/Map";
import PlaceSearchInput from "@/components/PlaceSearchInput";
import { icons } from "@/constants";
import { SCREEN_BOTTOM_PADDING, fonts, radius, space, useTheme } from "@/constants/theme";
import { useFavoritesStore, useLocationStore, useNearbyStore } from "@/store";
import { Landmark } from "@/types/type";

const MAX_CARDS = 10;

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

const Home = () => {
  const { colors, type, shadow } = useTheme();
  const { user, isLoaded } = useUser();
  const { setUserLocation, setDestinationLocation, userLatitude, userLongitude, userAddress } = useLocationStore();
  const { addToFavorites, removeFromFavorites, isFavorite } = useFavoritesStore();
  const { landmarks, loading, error: landmarksError, load, center, setCenter } = useNearbyStore();
  const [locationDenied, setLocationDenied] = useState(false);

  // Ask for location once, then remember where the user is.
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationDenied(true);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      const [place] = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        address: [place?.district || place?.name, place?.city || place?.region].filter(Boolean).join(", "),
      });
    })();
  }, [setUserLocation]);

  // Live landmarks around the long-pressed spot, or around the user (via /(api)/landmarks).
  useEffect(() => {
    if (center) load(center.latitude, center.longitude);
    else if (userLatitude && userLongitude) load(userLatitude, userLongitude);
  }, [center, userLatitude, userLongitude, load]);

  // Long-press the map: explore that spot. The name comes from the phone's own geocoder (free).
  const exploreSpot = async ({ latitude, longitude }: { latitude: number; longitude: number }) => {
    Vibration.vibrate(20);
    setCenter({ latitude, longitude });
    try {
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const parts = [place?.street || place?.name, place?.district || place?.city].filter(Boolean) as string[];
      const label = [...new Set(parts)].join(", ");
      if (label && useNearbyStore.getState().center?.latitude === latitude) setCenter({ latitude, longitude, label });
    } catch {
      // No name is fine; the banner falls back to "the pinned spot".
    }
  };

  const goTo = (latitude: number, longitude: number, address: string) => {
    setDestinationLocation({ latitude, longitude, address });
    router.push("/(root)/FindDirections");
  };

  const toggleFavorite = (landmark: Landmark) =>
    isFavorite(landmark.id) ? removeFromFavorites(landmark.id) : addToFavorites(landmark);

  const firstName =
    user?.firstName || user?.fullName?.split(" ")[0] || user?.primaryEmailAddress?.emailAddress?.split("@")[0] || "there";
  const avatar = user?.externalAccounts?.[0]?.imageUrl ?? user?.imageUrl;

  if (!isLoaded) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const listEmpty = locationDenied ? (
    <EmptyState
      icon="location-outline"
      title="Location is off"
      message="Turn on location for StreetSmart in your phone's settings to see places around you."
    />
  ) : loading || (!userLatitude && !landmarksError) ? (
    <EmptyState icon="compass-outline" title="Looking around you…" loading />
  ) : landmarksError ? (
    <EmptyState icon="cloud-offline-outline" tone="danger" title="Couldn't load nearby places" message={landmarksError} />
  ) : (
    <EmptyState
      icon="map-outline"
      title="Nothing nearby yet"
      message={center ? "No sights within 3 km of that spot. Long-press somewhere else on the map." : "No sights within 3 km. Long-press another spot on the map, or search for a place."}
    />
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={landmarks.slice(0, MAX_CARDS)}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <LandmarkCard
            item={{ ...item, is_favorite: isFavorite(item.id) }}
            onPress={(l) => goTo(l.latitude, l.longitude, l.address || l.name)}
            onFavoritePress={toggleFavorite}
          />
        )}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: SCREEN_BOTTOM_PADDING }}
        ListEmptyComponent={listEmpty}
        ListHeaderComponent={
          <View>
            {/* Greeting + avatar (opens Profile) */}
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.xl, paddingTop: space.lg }}>
              <View style={{ flex: 1 }}>
                <Text style={type.caption}>{greeting()}</Text>
                <Text style={[type.display, { marginTop: 2 }]} numberOfLines={1}>
                  {firstName} 👋
                </Text>
              </View>
              <TouchableOpacity onPress={() => router.push("/(root)/tabs/profile")} accessibilityLabel="Open profile">
                {avatar ? (
                  <Image source={{ uri: avatar }} style={{ width: 44, height: 44, borderRadius: 22 }} />
                ) : (
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontFamily: fonts.bold, color: colors.primary, fontSize: 18 }}>{firstName.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Where am I */}
            {!!userAddress && (
              <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.xl, marginTop: space.sm }}>
                <Ionicons name="location" size={14} color={colors.primary} />
                <Text style={[type.caption, { marginLeft: 4 }]} numberOfLines={1}>
                  {userAddress}
                </Text>
              </View>
            )}

            {/* Search */}
            <View style={{ paddingHorizontal: space.xl, marginTop: space.lg }}>
              <PlaceSearchInput icon={icons.search} handlePress={({ latitude, longitude, address }) => goTo(latitude, longitude, address)} />
            </View>

            {/* Map */}
            <View style={[{ marginHorizontal: space.xl, marginTop: space.xl, height: 220, borderRadius: radius.xl, overflow: "hidden", backgroundColor: colors.primarySoft }, shadow.sm]}>
              <Map onLongPress={exploreSpot} exploreCenter={center} />
            </View>

            {/* Exploring a pressed spot → banner with a way back; otherwise a one-line hint */}
            {center ? (
              <View style={{ flexDirection: "row", alignItems: "center", marginHorizontal: space.xl, marginTop: space.md, paddingVertical: space.sm, paddingLeft: space.md, paddingRight: space.sm, borderRadius: radius.lg, backgroundColor: colors.primarySoft }}>
                <Ionicons name="locate" size={16} color={colors.brand} />
                {/* Text gets the leftover width and truncates; the button keeps its size */}
                <View style={{ flex: 1, minWidth: 0, marginLeft: space.sm, marginRight: space.sm }}>
                  <Text style={[type.caption, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">
                    Exploring {center.label ?? "the pinned spot"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setCenter(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Show places near me again"
                  style={{ flexShrink: 0, flexDirection: "row", alignItems: "center", paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface }}
                >
                  <Ionicons name="navigate" size={13} color={colors.primary} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary, marginLeft: 4 }}>Near me</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: space.xl, marginTop: space.sm }}>
                <Ionicons name="hand-left-outline" size={13} color={colors.muted} />
                <Text style={[type.caption, { marginLeft: 4, fontSize: 12 }]}>Long-press the map to explore another spot</Text>
              </View>
            )}

            {/* Section title */}
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md }}>
              <Text style={type.title}>Nearby destinations</Text>
              {landmarks.length > 0 && (
                <Text style={type.caption}>
                  {Math.min(landmarks.length, MAX_CARDS)} within 3 km{center ? " of pin" : ""}
                </Text>
              )}
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
};

export default Home;
