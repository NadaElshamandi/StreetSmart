// Full-screen map with a floating card on top (used by Find Directions).
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { KeyboardAvoidingView, Platform, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Map from "@/components/Map";
import { useMapExplore } from "@/hooks/useMapExplore";
import { radius, space, useTheme } from "@/constants/theme";

const DirectionsLayout = ({ title, children }: { title: string; snapPoints?: string[]; children: React.ReactNode }) => {
  const { colors, type, shadow } = useTheme();
  const { onLongPress, onMarkerPress, origin } = useMapExplore();
  return (
  <View style={{ flex: 1, backgroundColor: colors.background }}>
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      <Map onLongPress={onLongPress} onMarkerPress={onMarkerPress} exploreCenter={origin} />
    </View>

    <SafeAreaView edges={["top"]} style={{ flex: 1 }} pointerEvents="box-none">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} pointerEvents="box-none">
        <View
          pointerEvents="auto"
          style={[
            {
              backgroundColor: colors.surface,
              marginHorizontal: space.lg,
              marginTop: space.md,
              padding: space.xl,
              borderRadius: radius.xl,
            },
            shadow.md,
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: space.sm }}>
            <TouchableOpacity
              onPress={() => router.back()}
              hitSlop={10}
              accessibilityLabel="Go back"
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.ink} />
            </TouchableOpacity>
            <Text style={[type.title, { marginLeft: space.md }]}>{title}</Text>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </View>
  );
};

export default DirectionsLayout;
