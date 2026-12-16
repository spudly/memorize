/**
 * Native host glue tests (#149), in the app package's Jest style:
 * appStorage delegates to AsyncStorage (mocked in-memory here —
 * the published AsyncStorage entry is ESM-only and cannot load in
 * Jest's CommonJS registry), and dataSourceFor always returns the
 * offline demo data source.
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

import { DemoDataSource } from "@emindray/client";

import { appStorage, dataSourceFor } from "./lib";

describe("appStorage", () => {
  it("round-trips values through AsyncStorage", async () => {
    await appStorage.setItem("memorize:data:v1", "{\"verses\":[]}");
    await expect(appStorage.getItem("memorize:data:v1")).resolves.toBe("{\"verses\":[]}");
  });

  it("resolves null for missing keys and removes stored values", async () => {
    await expect(appStorage.getItem("never-written")).resolves.toBeNull();
    await appStorage.setItem("to-remove", "x");
    await appStorage.removeItem("to-remove");
    await expect(appStorage.getItem("to-remove")).resolves.toBeNull();
  });
});

describe("dataSourceFor", () => {
  it("returns a DemoDataSource instance", () => {
    expect(dataSourceFor()).toBeInstanceOf(DemoDataSource);
  });

  it("serves the offline demo verses", async () => {
    const results = await dataSourceFor().search("Ether 12:27");
    expect(results).toHaveLength(1);
    expect(results[0]?.reference).toBe("Ether 12:27");
  });
});
