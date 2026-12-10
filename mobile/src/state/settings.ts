/** Device preferences. Night (pitch black) is the default look, as on the website. */
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

export type ThemeMode = "night" | "day" | "system";
const KEY = "tm_theme";

interface Settings {
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
}

const read = (): ThemeMode => {
  const v = Platform.OS === "web" ? (typeof localStorage === "undefined" ? null : localStorage.getItem(KEY)) : SecureStore.getItem(KEY);
  return v === "day" || v === "system" ? v : "night";
};

export const useSettings = create<Settings>((set) => ({
  theme: read(),
  setTheme: (theme) => {
    set({ theme });
    if (Platform.OS === "web") localStorage.setItem(KEY, theme);
    else SecureStore.setItem(KEY, theme);
  },
}));
