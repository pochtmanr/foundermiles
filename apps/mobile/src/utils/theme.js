import { useColorScheme } from "react-native";
import { useThemeStore, THEME_OPTIONS } from "../stores/themeStore";

export const useAppTheme = () => {
  const systemColorScheme = useColorScheme();
  const { themePreference } = useThemeStore();

  // Determine if dark mode based on preference
  let isDark;
  if (themePreference === THEME_OPTIONS.SYSTEM) {
    isDark = systemColorScheme === "dark";
  } else {
    isDark = themePreference === THEME_OPTIONS.DARK;
  }

  return {
    isDark,
    themePreference,
    colors: {
      // HeroUI Alpha Theme
      // Light: white background, white surface, dark text
      // Dark: black background, eclipse surface, light text
      background: isDark ? "#000000" : "#FFFFFF",
      surface: isDark ? "#171717" : "#FFFFFF",
      surfaceVariant: isDark ? "#262626" : "#F5F5F5",
      surfaceElevated: isDark ? "#2A2A2A" : "#FFFFFF",

      // Overlay (for modals, popovers)
      overlay: isDark ? "#262626" : "#FFFFFF",

      // Text colors
      primary: isDark ? "#FAFAFA" : "#171717",
      secondary: isDark ? "#A3A3A3" : "#737373",
      tertiary: isDark ? "#737373" : "#525252",
      placeholder: isDark ? "#525252" : "#A3A3A3",
      muted: isDark ? "#A3A3A3" : "#737373",

      // Border colors
      border: isDark ? "#262626" : "#E5E5E5",
      borderLight: isDark ? "#404040" : "#F5F5F5",
      divider: isDark ? "#525252" : "#A3A3A3",

      // Accent (CTA buttons) - Black in light, White in dark
      accent: isDark ? "#FAFAFA" : "#0A0A0A",
      accentForeground: isDark ? "#171717" : "#FAFAFA",

      // Default (secondary buttons)
      default: isDark ? "#171717" : "#F5F5F5",
      defaultForeground: isDark ? "#FAFAFA" : "#171717",

      // UI element colors
      dragHandle: isDark ? "#525252" : "#D4D4D4",
      icon: isDark ? "#A3A3A3" : "#525252",
      iconMuted: isDark ? "#525252" : "#A3A3A3",
      link: isDark ? "#FAFAFA" : "#171717",

      // Status colors
      success: "#22C55E",
      successLight: isDark ? "#14532D" : "#DCFCE7",
      warning: "#EAB308",
      warningLight: isDark ? "#422006" : "#FEF9C3",
      danger: "#EF4444",
      dangerLight: isDark ? "#450A0A" : "#FEE2E2",

      // Legacy accent colors (for compatibility)
      orange: isDark ? "#EA580C" : "#F97316",
      orangeLight: isDark ? "#431407" : "#FFEDD5",
      blue: isDark ? "#3B82F6" : "#2563EB",
      blueLight: isDark ? "#1E3A5F" : "#DBEAFE",
      green: isDark ? "#22C55E" : "#16A34A",
      greenLight: isDark ? "#14532D" : "#DCFCE7",
      yellow: isDark ? "#EAB308" : "#CA8A04",
      yellowLight: isDark ? "#422006" : "#FEF9C3",
      purple: isDark ? "#A855F7" : "#9333EA",
      purpleLight: isDark ? "#3B0764" : "#F3E8FF",
      pink: isDark ? "#EC4899" : "#DB2777",
    },
  };
};

export { THEME_OPTIONS };
