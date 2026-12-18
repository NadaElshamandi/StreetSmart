// One place for StreetSmart's look: colours (light + dark), type, spacing, radii, shadows.
// Screens call useTheme() so they switch instantly when the appearance setting changes.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform, TextStyle, useColorScheme, ViewStyle } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// Blue of the StreetSmart logo (assets/images/Logo.svg); used for map pins.
export const BRAND_BLUE = "#3B52B4";

export const lightColors = {
  primary: "#0286FF",
  primarySoft: "#EBF4FF",
  brand: BRAND_BLUE,
  ink: "#0F172A", // headings
  text: "#334155", // body
  muted: "#64748B", // secondary text
  subtle: "#94A3B8", // placeholders, inactive icons
  border: "#E2E8F0",
  background: "#F6F8FA",
  surface: "#FFFFFF",
  danger: "#E53E3E",
  dangerSoft: "#FFF5F5",
  heart: "#EF4444",
  success: "#38A169",
};

export type Palette = typeof lightColors;

// Dark slate surfaces, same blue accents, softened reds so nothing glares.
export const darkColors: Palette = {
  primary: "#3B9EFF",
  primarySoft: "#14263F",
  brand: "#6F86E8",
  ink: "#F1F5F9",
  text: "#CBD5E1",
  muted: "#94A3B8",
  subtle: "#64748B",
  border: "#253247",
  background: "#0B1220",
  surface: "#141D2E",
  danger: "#F87171",
  dangerSoft: "#2A1618",
  heart: "#F87171",
  success: "#4ADE80",
};

// Static export for code that runs outside components; prefer useTheme() in screens.
export const colors = lightColors;

// Plus Jakarta Sans, loaded in app/_layout.tsx
export const fonts = {
  regular: "Jakarta",
  medium: "Jakarta-Medium",
  semibold: "Jakarta-SemiBold",
  bold: "Jakarta-Bold",
  extrabold: "Jakarta-ExtraBold",
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };

type TypeScale = Record<"display" | "title" | "heading" | "body" | "bodyMedium" | "caption" | "label", TextStyle>;

const makeType = (c: Palette): TypeScale => ({
  display: { fontFamily: fonts.extrabold, fontSize: 26, color: c.ink, letterSpacing: -0.3 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: c.ink },
  heading: { fontFamily: fonts.bold, fontSize: 17, color: c.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, color: c.text },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, color: c.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: c.muted },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: c.muted, letterSpacing: 0.4, textTransform: "uppercase" },
});

const lightShadow: Record<"sm" | "md", ViewStyle> = {
  sm: Platform.select({
    ios: { shadowColor: "#0F172A", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    default: { elevation: 2 },
  })!,
  md: Platform.select({
    ios: { shadowColor: "#0F172A", shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
    default: { elevation: 6 },
  })!,
};

// Shadows barely show on dark backgrounds, so dark mode uses a hairline border instead.
const darkShadow: Record<"sm" | "md", ViewStyle> = {
  sm: { borderWidth: 1, borderColor: darkColors.border },
  md: { borderWidth: 1, borderColor: darkColors.border },
};

export const type = makeType(lightColors);
export const shadow = lightShadow;

// ------------------------------------------------------------------ appearance setting
export type Appearance = "system" | "light" | "dark";

interface AppearanceStore {
  appearance: Appearance;
  setAppearance: (a: Appearance) => void;
}

// Saved on the device, so the choice survives restarts.
export const useAppearanceStore = create<AppearanceStore>()(
  persist(
    (set) => ({
      appearance: "system",
      setAppearance: (appearance) => set({ appearance }),
    }),
    { name: "streetsmart-appearance", storage: createJSONStorage(() => AsyncStorage) },
  ),
);

const themes = {
  light: { colors: lightColors, type: makeType(lightColors), shadow: lightShadow, isDark: false },
  dark: { colors: darkColors, type: makeType(darkColors), shadow: darkShadow, isDark: true },
};

export type Theme = (typeof themes)["light"];

/** Current theme: the user's choice, or the phone's setting when "system". */
export function useTheme(): Theme {
  const system = useColorScheme();
  const appearance = useAppearanceStore((s) => s.appearance);
  const dark = appearance === "dark" || (appearance === "system" && system === "dark");
  return dark ? themes.dark : themes.light;
}

// Space reserved at the bottom of scrolling screens for the floating tab bar.
export const TAB_BAR_HEIGHT = 72;
export const SCREEN_BOTTOM_PADDING = TAB_BAR_HEIGHT + 32;

// Google Maps dark style (Android). iOS Apple Maps follows userInterfaceStyle instead.
export const DARK_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#1d2433" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8ea0b8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0b1220" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#1a2232" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#16302a" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2b3548" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1a2232" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#3a465c" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#232c3d" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1a2b" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4b6584" }] },
];
