import { router } from "expo-router";
import { FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/components/EmptyState";
import LandmarkCard from "@/components/LandmarkCard";
import ScreenHeader from "@/components/ScreenHeader";
import { SCREEN_BOTTOM_PADDING, useTheme } from "@/constants/theme";
import { useFavoritesStore, useLocationStore } from "@/store";
import { Landmark } from "@/types/type";

const Wishlist = () => {
  const { colors, type, shadow } = useTheme();
  const { favorites, removeFromFavorites, isFavorite } = useFavoritesStore();
  const { setDestinationLocation } = useLocationStore();

  const openDirections = (landmark: Landmark) => {
    setDestinationLocation({ latitude: landmark.latitude, longitude: landmark.longitude, address: landmark.address || landmark.name });
    router.push("/(root)/FindDirections");
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Saved"
        subtitle={favorites.length ? `${favorites.length} place${favorites.length === 1 ? "" : "s"} you want to visit` : undefined}
      />
      <FlatList
        data={favorites}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <LandmarkCard
            item={{ ...item, is_favorite: isFavorite(item.id) }}
            onPress={openDirections}
            onFavoritePress={(l) => removeFromFavorites(l.id)}
          />
        )}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: SCREEN_BOTTOM_PADDING, flexGrow: 1 }}
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="No saved places yet"
            message="Tap the heart on any place in Explore to keep it here for later."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

export default Wishlist;
