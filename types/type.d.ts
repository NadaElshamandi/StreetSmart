import { TextInputProps, TouchableOpacityProps, TextStyle, ViewStyle, ImageStyle } from "react-native";

// Tour Guide Types
declare interface Landmark {
  id: string; // Google Places place ID
  name: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  address: string;
  image_url?: string;
  rating?: number;
  is_favorite: boolean;
  created_at?: string;
  opening_hours?: string;
  entrance_fee?: string;
  website?: string;
}

declare interface LandmarkCardProps {
  item: Landmark;
  onPress: (landmark: Landmark) => void;
  onFavoritePress: (landmark: Landmark) => void;
}

declare interface FavoritesStore {
  favorites: Landmark[];
  addToFavorites: (landmark: Landmark) => void;
  removeFromFavorites: (landmarkId: string) => void;
  isFavorite: (landmarkId: string) => boolean;
}

// Map marker data for landmarks
declare interface LandmarkMarkerData {
  latitude: number;
  longitude: number;
  id: string;
  title: string;
  name: string;
  description: string;
  category: string;
  address: string;
  rating?: number;
  is_favorite: boolean;
}

declare interface MapProps {
  destinationLatitude?: number;
  destinationLongitude?: number;
  selectedLandmark?: string | null;
  onMapReady?: () => void;
}

declare interface ButtonProps extends TouchableOpacityProps {
  title: string;
  bgVariant?: "primary" | "secondary" | "danger" | "outline" | "success";
  textVariant?: "primary" | "default" | "secondary" | "danger" | "success";
  IconLeft?: React.ComponentType<any>;
  IconRight?: React.ComponentType<any>;
  className?: string;
}

declare interface GoogleInputProps {
  icon?: string;
  initialLocation?: string;
  containerStyle?: string;
  textInputBackgroundColor?: string;
  handlePress: ({
    latitude,
    longitude,
    address,
  }: {
    latitude: number;
    longitude: number;
    address: string;
  }) => void;
}

declare interface InputFieldProps extends TextInputProps {
  label: string;
  icon?: any;
  secureTextEntry?: boolean;
  labelStyle?: TextStyle;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  iconStyle?: ImageStyle;
  className?: string;
}

declare interface LocationStore {
  userLatitude: number | null;
  userLongitude: number | null;
  userAddress: string | null;
  destinationLatitude: number | null;
  destinationLongitude: number | null;
  destinationAddress: string | null;
  /** Where routes start. null = the user's real location. Set by long-pressing a full-screen map or the "From" box. */
  originLatitude: number | null;
  originLongitude: number | null;
  originAddress: string | null;
  setOrigin: (origin: { latitude: number; longitude: number; address: string } | null) => void;
  setUserLocation: ({
    latitude,
    longitude,
    address,
  }: {
    latitude: number;
    longitude: number;
    address: string;
  }) => void;
  setDestinationLocation: ({
    latitude,
    longitude,
    address,
  }: {
    latitude: number;
    longitude: number;
    address: string;
  }) => void;
}

declare interface LandmarkStore {
  landmarks: LandmarkMarkerData[];
  selectedLandmark: string | null;
  setSelectedLandmark: (landmarkId: string) => void;
  setLandmarks: (landmarks: LandmarkMarkerData[]) => void;
  clearSelectedLandmark: () => void;
}
declare interface NearbyStore {
  landmarks: Landmark[];
  loading: boolean;
  error: string | null;
  lastKey: string | null;
  /** Spot picked by long-pressing the map; null = around the user. */
  center: { latitude: number; longitude: number; label?: string } | null;
  setCenter: (center: { latitude: number; longitude: number; label?: string } | null) => void;
  load: (latitude: number, longitude: number) => Promise<void>;
}
