import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/components/EmptyState";
import ScreenHeader from "@/components/ScreenHeader";
import { SCREEN_BOTTOM_PADDING, radius, space, useTheme } from "@/constants/theme";

interface Notice {
  id: string;
  title: string;
  message: string;
}

const Notifications = () => {
  const { colors, type, shadow } = useTheme();
  // No notification source yet; the list renders real items once one exists.
  const notices: Notice[] = [];

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Alerts" />
      <FlatList
        data={notices}
        keyExtractor={(n) => n.id}
        renderItem={({ item }) => (
          <View style={[{ backgroundColor: colors.surface, marginHorizontal: space.xl, marginBottom: space.md, padding: space.lg, borderRadius: radius.lg }, shadow.sm]}>
            <Text style={type.heading}>{item.title}</Text>
            <Text style={[type.caption, { marginTop: 4 }]}>{item.message}</Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: SCREEN_BOTTOM_PADDING, flexGrow: 1 }}
        ListEmptyComponent={
          <EmptyState icon="notifications-outline" title="You're all caught up" message="Updates about your saved places will show up here." />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

export default Notifications;
