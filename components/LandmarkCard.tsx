// Card for a nearby place: photo (or a small map), name, category, distance, favourite.
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Pressable, Text, TouchableOpacity, View } from "react-native";

import { fonts, radius, space, useTheme } from "@/constants/theme";
import { distanceMeters, formatDistance } from "@/lib/geo";
import { useLocationStore } from "@/store";
import { LandmarkCardProps } from "@/types/type";

const geoapifyKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;

const LandmarkCard = ({ item, onPress, onFavoritePress }: LandmarkCardProps) => {
  const { colors, type, shadow, isDark } = useTheme();
  const { userLatitude, userLongitude } = useLocationStore();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  // Prefer a real photo (Wikimedia Commons); fall back to a small map of the spot.
  // Same URL shape that worked before the redesign; the pin is drawn on top in the app,
  // so a bad marker parameter can never blank the whole thumbnail.
  const mapUrl =
    geoapifyKey && !mapFailed
      ? `https://maps.geoapify.com/v1/staticmap?style=${isDark ? "dark-matter" : "osm-bright"}&width=300&height=300&center=lonlat:${item.longitude},${item.latitude}&zoom=15&apiKey=${geoapifyKey}`
      : null;
  const showPhoto = !!item.image_url && !photoFailed;
  const imageUrl = showPhoto ? item.image_url! : mapUrl;

  const distance =
    userLatitude && userLongitude
      ? formatDistance(distanceMeters({ latitude: userLatitude, longitude: userLongitude }, item))
      : "";

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          padding: space.md,
          marginHorizontal: space.xl,
          marginBottom: space.md,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        shadow.sm,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.category}${distance ? `, ${distance} away` : ""}`}
    >
      <View style={{ width: 84, height: 84, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.primarySoft }}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
            onError={(e) => {
              console.log("Card image failed:", item.name, e.nativeEvent?.error);
              showPhoto ? setPhotoFailed(true) : setMapFailed(true);
            }}
          />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="map-outline" size={26} color={colors.primary} />
          </View>
        )}
        {/* Pin over the map thumbnail (not over photos) */}
        {!showPhoto && (
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="location" size={26} color={colors.brand} style={{ marginTop: -12 }} />
          </View>
        )}
      </View>

      <View style={{ flex: 1, marginLeft: space.md }}>
        <Text style={[type.heading, { fontSize: 16 }]} numberOfLines={1}>
          {item.name}
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
          <View
            style={{
              backgroundColor: colors.primarySoft,
              borderRadius: radius.pill,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.primary }} numberOfLines={1}>
              {item.category}
            </Text>
          </View>
          {!!distance && (
            <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 8 }}>
              <Ionicons name="walk-outline" size={14} color={colors.muted} />
              <Text style={[type.caption, { marginLeft: 2, fontSize: 12 }]}>{distance}</Text>
            </View>
          )}
          {typeof item.rating === "number" && (
            <View style={{ flexDirection: "row", alignItems: "center", marginLeft: 8 }}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={[type.caption, { marginLeft: 2, fontSize: 12 }]}>{item.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        {!!item.address && (
          <Text style={[type.caption, { marginTop: 6 }]} numberOfLines={1}>
            {item.address}
          </Text>
        )}
      </View>

      <TouchableOpacity
        onPress={() => onFavoritePress(item)}
        hitSlop={10}
        style={{ alignSelf: "flex-start", padding: 4, marginLeft: 4 }}
        accessibilityRole="button"
        accessibilityLabel={item.is_favorite ? "Remove from wishlist" : "Save to wishlist"}
      >
        <Ionicons
          name={item.is_favorite ? "heart" : "heart-outline"}
          size={22}
          color={item.is_favorite ? colors.heart : colors.subtle}
        />
      </TouchableOpacity>
    </Pressable>
  );
};

export default LandmarkCard;
