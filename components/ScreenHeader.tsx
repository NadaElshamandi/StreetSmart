// Consistent title block for the tab screens.
import { ReactNode } from "react";
import { Text, View } from "react-native";

import { space, useTheme } from "@/constants/theme";

const ScreenHeader = ({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) => {
  const { colors, type } = useTheme();
  return (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: space.xl,
      paddingTop: space.lg,
      paddingBottom: space.md,
      backgroundColor: colors.background,
    }}
  >
    <View style={{ flex: 1 }}>
      <Text style={type.display}>{title}</Text>
      {!!subtitle && <Text style={[type.caption, { marginTop: 2 }]}>{subtitle}</Text>}
    </View>
    {right}
  </View>
  );
};

export default ScreenHeader;
