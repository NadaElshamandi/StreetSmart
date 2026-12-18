import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

import DirectionsLayout from "@/components/DirectionsLayout";
import PlaceSearchInput from "@/components/PlaceSearchInput";
import { icons } from "@/constants";
import { fonts, radius, space, useTheme } from "@/constants/theme";
import { useLocationStore } from "@/store";

const FindDirections = () => {
  const { colors, type, shadow } = useTheme();
  const { userAddress, destinationAddress, destinationLatitude, setDestinationLocation, setUserLocation } = useLocationStore();

  return (
    <DirectionsLayout title="Directions">
      <Text style={[type.label, { marginTop: space.md, marginBottom: space.sm }]}>From</Text>
      <View style={{ minHeight: 50, zIndex: 2 }}>
        <PlaceSearchInput
          icon={icons.point}
          initialLocation={userAddress || "Your location"}
          textInputBackgroundColor={colors.background}
          handlePress={({ latitude, longitude, address }) => setUserLocation({ latitude, longitude, address })}
        />
      </View>

      <Text style={[type.label, { marginTop: space.lg, marginBottom: space.sm }]}>To</Text>
      <View style={{ minHeight: 50, zIndex: 1 }}>
        <PlaceSearchInput
          icon={icons.location}
          initialLocation={destinationAddress || "Where to?"}
          textInputBackgroundColor={colors.background}
          handlePress={({ latitude, longitude, address }) => setDestinationLocation({ latitude, longitude, address })}
        />
      </View>

      <TouchableOpacity
        disabled={!destinationLatitude}
        onPress={() => router.push(`/(root)/tabs/Directions`)}
        style={{
          marginTop: space.xl,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 15,
          borderRadius: radius.lg,
          backgroundColor: destinationLatitude ? colors.primary : colors.border,
        }}
        accessibilityRole="button"
      >
        <Ionicons name="navigate" size={18} color="white" />
        <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: "white", marginLeft: 8 }}>Start</Text>
      </TouchableOpacity>
    </DirectionsLayout>
  );
};

export default FindDirections;
