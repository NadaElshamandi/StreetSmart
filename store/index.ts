import { create } from "zustand";

import { fetchAPI } from "@/lib/fetch";
import type { RouteResult, TravelMode } from "@/lib/directions";
import { LandmarkStore, LocationStore, LandmarkMarkerData, FavoritesStore, Landmark, NearbyStore } from "@/types/type";

// Simple authentication store for managing auth state
interface AuthStore {
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (completed: boolean) => void;
  isInitializing: boolean;
  setIsInitializing: (initializing: boolean) => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  hasCompletedOnboarding: false,
  setHasCompletedOnboarding: (completed: boolean) =>
    set({ hasCompletedOnboarding: completed }),
  isInitializing: true,
  setIsInitializing: (initializing: boolean) =>
    set({ isInitializing: initializing }),
}));

export const useLocationStore = create<LocationStore>((set) => ({
  userLatitude: null,
  userLongitude: null,
  userAddress: null,
  destinationLatitude: null,
  destinationLongitude: null,
  destinationAddress: null,
  setUserLocation: ({
    latitude,
    longitude,
    address,
  }: {
    latitude: number;
    longitude: number;
    address: string;
  }) => {
    set(() => ({
      userLatitude: latitude,
      userLongitude: longitude,
      userAddress: address,
    }));
  },

  setDestinationLocation: ({
    latitude,
    longitude,
    address,
  }: {
    latitude: number;
    longitude: number;
    address: string;
  }) => {
    set(() => ({
      destinationLatitude: latitude,
      destinationLongitude: longitude,
      destinationAddress: address,
    }));
  },
}));

export const useLandmarkStore = create<LandmarkStore>((set) => ({
  landmarks: [] as LandmarkMarkerData[],
  selectedLandmark: null,
  setSelectedLandmark: (landmarkId: string) =>
    set(() => ({ selectedLandmark: landmarkId })),
  setLandmarks: (landmarks: LandmarkMarkerData[]) => set(() => ({ landmarks })),
  clearSelectedLandmark: () => set(() => ({ selectedLandmark: null })),
}));

export const useFavoritesStore = create<FavoritesStore>((set, get) => ({
  favorites: [],
  addToFavorites: (landmark: Landmark) => {
    set((state) => ({
      favorites: [...state.favorites, { ...landmark, is_favorite: true }],
    }));
  },
  removeFromFavorites: (landmarkId: string) => {
    set((state) => ({
      favorites: state.favorites.filter((landmark) => landmark.id !== landmarkId),
    }));
  },
  isFavorite: (landmarkId: string) => {
    const { favorites } = get();
    return favorites.some((landmark) => landmark.id === landmarkId);
  },
}));

// Live nearby landmarks from the /(api)/landmarks route (Google Places Nearby Search).
// Shared by the home list and the map, so the API is called once per location.
export const useNearbyStore = create<NearbyStore>((set, get) => ({
  landmarks: [],
  loading: false,
  error: null,
  lastKey: null,
  load: async (latitude: number, longitude: number) => {
    const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
    if (get().loading || get().lastKey === key) return;
    set({ loading: true, error: null, lastKey: key });
    try {
      const res = await fetchAPI(`/(api)/landmarks?lat=${latitude}&lng=${longitude}`);
      set({ landmarks: res.data ?? [], loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false, lastKey: null });
    }
  },
}));

// Route from the user to the destination, via /(api)/route (Geoapify Routing).
interface RouteStore {
  route: RouteResult | null;
  mode: TravelMode;
  loading: boolean;
  error: string | null;
  setMode: (mode: TravelMode) => void;
  load: (from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }) => Promise<void>;
  clear: () => void;
}

export const useRouteStore = create<RouteStore>((set, get) => ({
  route: null,
  mode: "walk",
  loading: false,
  error: null,
  setMode: (mode) => set({ mode }),
  load: async (from, to) => {
    const { mode } = get();
    set({ loading: true, error: null });
    try {
      const res = await fetchAPI(
        `/(api)/route?from=${from.latitude},${from.longitude}&to=${to.latitude},${to.longitude}&mode=${mode}`,
      );
      set({ route: res.data, loading: false });
    } catch (e) {
      set({ route: null, error: (e as Error).message, loading: false });
    }
  },
  clear: () => set({ route: null, error: null }),
}));
