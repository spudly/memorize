/**
 * Native sync controller factory tests (#149 T3), in the app
 * package's Jest style: with EXPO_PUBLIC_SERVER_URL unset (as in
 * the test env) there is no sync controller at all. AsyncStorage
 * is mocked in-memory — its published entry is ESM-only and
 * cannot load in Jest's CommonJS registry.
 */
jest.mock("@react-native-async-storage/async-storage", () => {
  const map = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: (key: string) => Promise.resolve(map.get(key) ?? null),
      setItem: (key: string, value: string) => {
        map.set(key, value);
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        map.delete(key);
        return Promise.resolve();
      },
    },
  };
});

import type { MemorizeStore } from "@emindray/client";

import { createAppSyncController } from "./syncClient";

describe("createAppSyncController", () => {
  it("returns null when EXPO_PUBLIC_SERVER_URL is unset", () => {
    // The factory reads the env at module load and again per call;
    // the test env sets no EXPO_PUBLIC_* values.
    expect(process.env.EXPO_PUBLIC_SERVER_URL).toBeUndefined();
    const store = {} as unknown as MemorizeStore;
    expect(createAppSyncController(store)).toBeNull();
  });
});
