import React, { useEffect, useRef } from "react";
import { Text, View, Animated, Dimensions, TouchableOpacity, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import Map from "@/components/Map";
import PlaceSearchInput from "@/components/PlaceSearchInput";
import { useLocationStore, useRouteStore } from "@/store";
import { formatRoute } from "@/lib/directions";
import { Ionicons } from "@expo/vector-icons";
import { fonts, radius, space, TAB_BAR_HEIGHT, useTheme } from "@/constants/theme";
import { icons } from "@/constants";
import { useMapExplore } from "@/hooks/useMapExplore";

const { height: screenHeight } = Dimensions.get('window');

const Directions = () => {
  const { colors, type, shadow } = useTheme();
  const {
    userAddress,
    destinationAddress,
    setDestinationLocation,
    setOrigin,
    originAddress,
    userLatitude,
    userLongitude,
    destinationLatitude,
    destinationLongitude,
  } = useLocationStore();
  const { route, mode, loading, error, setMode, load } = useRouteStore();
  const { onLongPress, onMarkerPress, startFromMe, origin } = useMapExplore();

  // Start = long-pressed spot (or "From" search), else the user's real location.
  const startLat = origin?.latitude ?? userLatitude;
  const startLng = origin?.longitude ?? userLongitude;

  // Fetch the route whenever either end or the travel mode changes.
  useEffect(() => {
    if (startLat && startLng && destinationLatitude && destinationLongitude) {
      load(
        { latitude: startLat, longitude: startLng },
        { latitude: destinationLatitude, longitude: destinationLongitude },
      );
    }
  }, [startLat, startLng, destinationLatitude, destinationLongitude, mode, load]);

  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start the animation after a short delay
    const timer = setTimeout(() => {
      Animated.timing(slideAnim, {
        toValue: -screenHeight * 0.6, // Move up by 60% of screen height
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }, 500);

    return () => clearTimeout(timer);
  }, [slideAnim]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      {/* Full Screen Map Background */}
      <View style={{ 
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1,
      }}>
        <Map showRoute onLongPress={onLongPress} onMarkerPress={onMarkerPress} exploreCenter={origin} />
      </View>

      {/* Back Button */}
      <View style={{
        position: 'absolute',
        top: 60,
        left: 20,
        zIndex: 10,
      }}>
        <TouchableOpacity onPress={() => router.back()}>
          <View style={{
            width: 40,
            height: 40,
            backgroundColor: 'rgba(255, 255, 255, 0.9)',
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: {
              width: 0,
              height: 2,
            },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
            elevation: 5,
          }}>
            <Image
              source={icons.back}
              resizeMode="contain"
              style={{ width: 24, height: 24 }}
            />
          </View>
        </TouchableOpacity>
      </View>

      {/* Route summary: distance, time, walk/drive */}
      <View style={[{
        position: 'absolute', left: space.lg, right: space.lg, bottom: TAB_BAR_HEIGHT + space.xl, zIndex: 10,
        backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl,
      }, shadow.md]}>
        {/* From: your location, or the long-pressed spot with a way back */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={origin ? "locate" : "navigate"} size={18} color={colors.brand} />
          </View>
          <View style={{ flex: 1, minWidth: 0, marginLeft: space.md, marginRight: space.sm }}>
            <Text style={type.caption}>From</Text>
            <Text numberOfLines={1} style={[type.bodyMedium, { color: colors.ink }]}>
              {origin ? originAddress ?? "Pinned spot" : "Your location"}
            </Text>
          </View>
          {origin && (
            <TouchableOpacity
              onPress={startFromMe}
              accessibilityRole="button"
              accessibilityLabel="Start from my location"
              style={{ flexShrink: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.background }}
            >
              <Ionicons name="navigate" size={13} color={colors.primary} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.primary, marginLeft: 4 }}>Me</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.dangerSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="flag" size={18} color={colors.danger} />
          </View>
          <View style={{ flex: 1, marginLeft: space.md }}>
            <Text style={type.caption}>Destination</Text>
            <Text numberOfLines={1} style={[type.bodyMedium, { color: colors.ink }]}>
              {destinationAddress ?? "Choose a destination"}
            </Text>
          </View>
        </View>

        <Text style={[type.display, { marginTop: space.lg }]}>
          {loading ? "Finding a route…" : error ? "No route found" : route ? formatRoute(route) : "—"}
        </Text>
        {error && !loading && (
          <Text style={[type.caption, { color: colors.danger, marginTop: 4 }]}>{error}</Text>
        )}
        <Text style={[type.caption, { fontSize: 12, marginTop: 4 }]}>
          Long-press the map to start there · tap a pin to go there
        </Text>

        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
          {([["walk", "walk", "Walk"], ["drive", "car", "Drive"]] as const).map(([m, iconName, label]) => (
            <TouchableOpacity
              key={m}
              onPress={() => setMode(m)}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === m }}
              style={{
                flex: 1, flexDirection: 'row', paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
                backgroundColor: mode === m ? colors.primary : colors.background,
              }}
            >
              <Ionicons name={mode === m ? iconName : (`${iconName}-outline` as const)} size={18} color={mode === m ? 'white' : colors.text} />
              <Text style={{ fontFamily: fonts.semibold, marginLeft: 6, color: mode === m ? 'white' : colors.text }}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Animated Input Container */}
      <Animated.View 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 5,
          transform: [{ translateY: slideAnim }],
          backgroundColor: colors.surface,
          paddingTop: 120,
          paddingBottom: 40,
          paddingHorizontal: 20,
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 2,
          },
          shadowOpacity: 0.25,
          shadowRadius: 3.84,
          elevation: 5,
        }}
      >
        <Text style={{ 
          fontSize: 24, 
          fontWeight: 'bold', 
          marginBottom: 30, 
          color: colors.ink,
          textAlign: 'center'
        }}>
          Directions
        </Text>

        <View style={{ marginVertical: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12, color: colors.ink }}>
            From
          </Text>
          <View style={{ minHeight: 50, zIndex: 2 }}>
            <PlaceSearchInput
              icon={icons.point}
              initialLocation={originAddress || userAddress || "Enter starting location"}
              containerStyle=""
              textInputBackgroundColor={colors.background}
              handlePress={({ latitude, longitude, address }) => {
                setOrigin({ latitude, longitude, address });
              }}
            />
          </View>
        </View>

        <View style={{ marginVertical: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 12, color: colors.ink }}>
            To
          </Text>
          <View style={{ minHeight: 50, zIndex: 1 }}>
            <PlaceSearchInput
              icon={icons.location}
              initialLocation={destinationAddress || "Enter destination"}
              containerStyle=""
              textInputBackgroundColor={colors.background}
              handlePress={({ latitude, longitude, address }) => {
                setDestinationLocation({
                  latitude,
                  longitude,
                  address,
                });
              }}
            />
          </View>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

export default Directions;
