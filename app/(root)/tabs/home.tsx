import { useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Text, TouchableOpacity, View } from "react-native";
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
  const { landmarks, loading, error: landmarksError, load } = useNearbyStore();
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

  // Live landmarks near the user (via /(api)/landmarks).
  useEffect(() => {
    if (userLatitude && userLongitude) load(userLatitude, userLongitude);
  }, [userLatitude, userLongitude, load]);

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
    <EmptyState icon="map-outline" title="Nothing nearby yet" message="No sights within 3 km. Try searching for a place instead." />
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
              <Map />
            </View>

            {/* Section title */}
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md }}>
              <Text style={type.title}>Nearby destinations</Text>
              {landmarks.length > 0 && (
                <Text style={type.caption}>
                  {Math.min(landmarks.length, MAX_CARDS)} within 3 km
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
