import { useAuth, useUser } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ComponentProps } from "react";
import { Alert, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScreenHeader from "@/components/ScreenHeader";
import { SCREEN_BOTTOM_PADDING, fonts, radius, space, useTheme } from "@/constants/theme";
import { Appearance, useAppearanceStore } from "@/constants/theme";
import { useFavoritesStore } from "@/store";

type IconName = ComponentProps<typeof Ionicons>["name"];

const InfoRow = ({ icon, label, value, last }: { icon: IconName; label: string; value?: string | null; last?: boolean }) => {
  const { colors, type } = useTheme();
  return (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: space.md,
      borderBottomWidth: last ? 0 : 1,
      borderBottomColor: colors.border,
    }}
  >
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySoft,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={icon} size={18} color={colors.primary} />
    </View>
    <View style={{ flex: 1, marginLeft: space.md }}>
      <Text style={type.caption}>{label}</Text>
      <Text style={[type.bodyMedium, { color: value ? colors.ink : colors.subtle, marginTop: 1 }]} numberOfLines={1}>
        {value || "Not added"}
      </Text>
    </View>
  </View>
  );
};

const APPEARANCE_OPTIONS: { value: Appearance; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "phone-portrait-outline" },
  { value: "light", label: "Light", icon: "sunny-outline" },
  { value: "dark", label: "Dark", icon: "moon-outline" },
];

const Profile = () => {
  const { colors, type, shadow } = useTheme();
  const { appearance, setAppearance } = useAppearanceStore();
  const { user } = useUser();
  const { signOut } = useAuth();
  const savedCount = useFavoritesStore((s) => s.favorites.length);

  const name = user?.fullName || user?.firstName || user?.primaryEmailAddress?.emailAddress?.split("@")[0] || "Traveller";
  const email = user?.primaryEmailAddress?.emailAddress;
  const avatar = user?.externalAccounts?.[0]?.imageUrl ?? user?.imageUrl;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
    : null;

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "You can sign back in any time.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut();
          } finally {
            router.replace("/(auth)/welcome");
          }
        },
      },
    ]);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Profile" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: SCREEN_BOTTOM_PADDING }}
        showsVerticalScrollIndicator={false}
      >
        {/* Identity */}
        <View style={[{ backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, alignItems: "center" }, shadow.sm]}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={{ width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: colors.primarySoft }} />
          ) : (
            <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 32, color: colors.primary }}>{name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={[type.title, { marginTop: space.md }]} numberOfLines={1}>{name}</Text>
          {!!email && <Text style={[type.caption, { marginTop: 2 }]} numberOfLines={1}>{email}</Text>}

          <View style={{ flexDirection: "row", marginTop: space.lg, gap: space.md }}>
            <View style={{ flex: 1, backgroundColor: colors.background, borderRadius: radius.md, paddingVertical: space.md, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>{savedCount}</Text>
              <Text style={type.caption}>Saved places</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: colors.background, borderRadius: radius.md, paddingVertical: space.md, alignItems: "center" }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 18, color: colors.ink }}>{memberSince ?? "—"}</Text>
              <Text style={type.caption}>Member since</Text>
            </View>
          </View>
        </View>

        {/* Details */}
        <Text style={[type.label, { marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.xs }]}>Account details</Text>
        <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: space.lg }, shadow.sm]}>
          <InfoRow icon="person-outline" label="First name" value={user?.firstName} />
          <InfoRow icon="person-outline" label="Last name" value={user?.lastName} />
          <InfoRow icon="mail-outline" label="Email" value={email} />
          <InfoRow icon="call-outline" label="Phone" value={user?.primaryPhoneNumber?.phoneNumber} last />
        </View>

        {/* Appearance: System / Light / Dark, saved on the device */}
        <Text style={[type.label, { marginTop: space.xxl, marginBottom: space.sm, marginLeft: space.xs }]}>Appearance</Text>
        <View style={[{ flexDirection: "row", backgroundColor: colors.surface, borderRadius: radius.lg, padding: 4 }, shadow.sm]}>
          {APPEARANCE_OPTIONS.map((o) => {
            const selected = appearance === o.value;
            return (
              <TouchableOpacity
                key={o.value}
                onPress={() => setAppearance(o.value)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{
                  flex: 1,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 10,
                  borderRadius: radius.md,
                  backgroundColor: selected ? colors.primary : "transparent",
                }}
              >
                <Ionicons name={o.icon} size={16} color={selected ? "white" : colors.muted} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 13, marginLeft: 6, color: selected ? "white" : colors.text }}>{o.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Sign out lives here now, not as an "×" on the home screen */}
        <TouchableOpacity
          onPress={confirmSignOut}
          style={{
            marginTop: space.xxl,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14,
            borderRadius: radius.lg,
            backgroundColor: colors.dangerSoft,
          }}
          accessibilityRole="button"
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.danger, marginLeft: 8 }}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Profile;
