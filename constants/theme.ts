// One place for StreetSmart's look: colours, type, spacing, radii, shadows.
// Colours follow the existing Tailwind palette (primary-500 = #0286FF).
import { Platform, TextStyle, ViewStyle } from "react-native";

export const colors = {
  primary: "#0286FF",
  primarySoft: "#EBF4FF",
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

export const type: Record<string, TextStyle> = {
  display: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.ink, letterSpacing: -0.3 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink },
  heading: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, letterSpacing: 0.4, textTransform: "uppercase" },
};

export const shadow: Record<"sm" | "md", ViewStyle> = {
  sm: Platform.select({
    ios: { shadowColor: "#0F172A", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    default: { elevation: 2 },
  })!,
  md: Platform.select({
    ios: { shadowColor: "#0F172A", shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
    default: { elevation: 6 },
  })!,
};

// Space reserved at the bottom of scrolling screens for the floating tab bar.
export const TAB_BAR_HEIGHT = 72;
export const SCREEN_BOTTOM_PADDING = TAB_BAR_HEIGHT + 32;
