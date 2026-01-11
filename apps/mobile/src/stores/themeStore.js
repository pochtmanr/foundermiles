import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const THEME_OPTIONS = {
  SYSTEM: "system",
  LIGHT: "light",
  DARK: "dark",
};

export const useThemeStore = create(
  persist(
    (set) => ({
      themePreference: THEME_OPTIONS.SYSTEM, // 'system', 'light', 'dark'
      setThemePreference: (preference) => set({ themePreference: preference }),
    }),
    {
      name: "theme-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
