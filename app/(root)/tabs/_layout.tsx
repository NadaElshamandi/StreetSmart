import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { ComponentProps } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TAB_BAR_HEIGHT, fonts, useTheme } from "@/constants/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

const TabIcon = ({ name, focused, title }: { name: IconName; focused: boolean; title: string }) => {
  const { colors } = useTheme();
  return (
  <View style={{ alignItems: "center", justifyContent: "center", width: 72, paddingTop: 6 }}>
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: focused ? colors.primarySoft : "transparent",
      }}
    >
      <Ionicons name={focused ? name : (`${name}-outline` as IconName)} size={22} color={focused ? colors.primary : colors.subtle} />
    </View>
    <Text
      numberOfLines={1}
      style={{ fontFamily: focused ? fonts.semibold : fonts.medium, fontSize: 11, marginTop: 3, color: focused ? colors.primary : colors.subtle }}
    >
      {title}
    </Text>
  </View>
  );
};

export default function Layout() {
  const insets = useSafeAreaInsets();
  const { colors, shadow } = useTheme();

  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom,
          ...shadow.md,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: "Explore", tabBarIcon: ({ focused }) => <TabIcon name="compass" focused={focused} title="Explore" /> }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{ title: "Saved", tabBarIcon: ({ focused }) => <TabIcon name="heart" focused={focused} title="Saved" /> }}
      />
      <Tabs.Screen
        name="notifications"
        options={{ title: "Alerts", tabBarIcon: ({ focused }) => <TabIcon name="notifications" focused={focused} title="Alerts" /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", tabBarIcon: ({ focused }) => <TabIcon name="person" focused={focused} title="Profile" /> }}
      />
      <Tabs.Screen name="Directions" options={{ title: "Directions", href: null }} />
    </Tabs>
  );
}
