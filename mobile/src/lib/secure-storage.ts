/**
 * Session storage for Supabase: the Android Keystore (expo-secure-store) on the phone, localStorage on web.
 *
 * SecureStore values should stay under 2048 bytes and a Supabase session is larger, so a value is split into
 * chunks stored under `<key>.0`, `<key>.1`… with the chunk count under `<key>`. Nothing touches plain storage.
 */
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const CHUNK = 1800;
// SecureStore keys may only contain letters, digits, ".", "-" and "_".
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, "_");

async function removeChunks(key: string, from: number, to: number) {
  for (let i = from; i < to; i++) await SecureStore.deleteItemAsync(`${key}.${i}`);
}

const native = {
  async getItem(raw: string): Promise<string | null> {
    const key = safe(raw);
    const count = Number(await SecureStore.getItemAsync(key));
    if (!count) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      const part = await SecureStore.getItemAsync(`${key}.${i}`);
      if (part === null) return null; // torn write: treat as signed out rather than use half a session
      parts.push(part);
    }
    return parts.join("");
  },
  async setItem(raw: string, value: string): Promise<void> {
    const key = safe(raw);
    const old = Number(await SecureStore.getItemAsync(key)) || 0;
    const count = Math.max(1, Math.ceil(value.length / CHUNK));
    for (let i = 0; i < count; i++) await SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
    await SecureStore.setItemAsync(key, String(count));
    await removeChunks(key, count, old);
  },
  async removeItem(raw: string): Promise<void> {
    const key = safe(raw);
    const old = Number(await SecureStore.getItemAsync(key)) || 0;
    await SecureStore.deleteItemAsync(key);
    await removeChunks(key, 0, old);
  },
};

const web = {
  getItem: async (key: string) => (typeof localStorage === "undefined" ? null : localStorage.getItem(key)),
  setItem: async (key: string, value: string) => localStorage.setItem(key, value),
  removeItem: async (key: string) => localStorage.removeItem(key),
};

export const secureStorage = Platform.OS === "web" ? web : native;
