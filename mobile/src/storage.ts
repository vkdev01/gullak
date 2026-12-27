/**
 * Mobile storage adapter: the Sarvam key in SecureStore, everything else in
 * AsyncStorage. The core reads synchronously, so the values it needs are
 * hydrated into memory once at boot before the first screen renders.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { setStorage } from "@gullak/core/storage";

const SECURE_KEYS = new Set(["gullak.sarvam_key"]);
const PRELOAD = ["gullak_token", "gullak.chat_model", "gullak.sarvam_key"];

const cache = new Map<string, string>();

const read = (key: string) =>
  SECURE_KEYS.has(key) ? SecureStore.getItemAsync(key) : AsyncStorage.getItem(key);
const write = (key: string, value: string) =>
  SECURE_KEYS.has(key) ? SecureStore.setItemAsync(key, value) : AsyncStorage.setItem(key, value);
const drop = (key: string) =>
  SECURE_KEYS.has(key) ? SecureStore.deleteItemAsync(key) : AsyncStorage.removeItem(key);

export async function hydrateStorage(): Promise<void> {
  await Promise.all(
    PRELOAD.map(async (key) => {
      const value = await read(key).catch(() => null);
      if (value !== null) cache.set(key, value);
    }),
  );
}

setStorage({
  getItem: (key) => cache.get(key) ?? null,
  setItem: (key, value) => {
    cache.set(key, value);
    void write(key, value).catch(() => undefined);
  },
  removeItem: (key) => {
    cache.delete(key);
    void drop(key).catch(() => undefined);
  },
});
