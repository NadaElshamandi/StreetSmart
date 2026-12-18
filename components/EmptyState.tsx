// Friendly placeholder for empty lists, errors and loading.
import { Ionicons } from "@expo/vector-icons";
import { ComponentProps } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { fonts, radius, space, useTheme } from "@/constants/theme";

type IconName = ComponentProps<typeof Ionicons>["name"];

const EmptyState = ({
  icon,
  title,
  message,
  loading = false,
  tone = "neutral",
}: {
  icon: IconName;
  title: string;
  message?: string;
  loading?: boolean;
  tone?: "neutral" | "danger";
}) => {
  const { colors, type } = useTheme();
  return (
  <View style={{ alignItems: "center", paddingHorizontal: space.xxl, paddingVertical: space.xxl }}>
    <View
      style={{
        width: 64,
        height: 64,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tone === "danger" ? colors.dangerSoft : colors.primarySoft,
        marginBottom: space.lg,
      }}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Ionicons name={icon} size={28} color={tone === "danger" ? colors.danger : colors.primary} />
      )}
    </View>
    <Text style={[type.heading, { textAlign: "center", fontFamily: fonts.bold }]}>{title}</Text>
    {!!message && <Text style={[type.caption, { textAlign: "center", marginTop: 6, lineHeight: 19 }]}>{message}</Text>}
  </View>
  );
};

export default EmptyState;
