/**
 * useLocaleReady tests (#110), in the app package's Jest style:
 * the hook starts not-ready, activates the stored choice ahead of
 * the device locales, falls back to the device locales when the
 * stored-choice read fails, and flips to ready once activation
 * settles. React's useState / useEffect and expo-localization are
 * stubbed so the hook can run outside a renderer.
 */
import type { KeyValueStorage } from "@emindray/client";
import { getLocales } from "expo-localization";
import * as React from "react";

import { i18n, LOCALE_STORAGE_KEY } from "./i18n";
import { useLocaleReady } from "./useLocaleReady";

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  const effects: (() => void)[] = [];
  const setters: jest.Mock[] = [];
  return {
    ...actual,
    useState: (isInitialReady: boolean) => {
      const setter = jest.fn();
      setters.push(setter);
      return [isInitialReady, setter];
    },
    useEffect: (effect: () => void) => {
      effects.push(effect);
    },
    __effects: effects,
    __setters: setters,
  };
});

jest.mock("expo-localization", () => ({
  getLocales: jest.fn(),
}));

type HookReact = {
  __effects: (() => void)[];
  __setters: jest.Mock[];
};

const hookReact = React as unknown as HookReact;
const mockGetLocales = getLocales as jest.Mock;

function storageDouble(stored: string | null, shouldFail = false): KeyValueStorage {
  const storage: KeyValueStorage = {
    getItem: (_key: string) =>
      shouldFail ? Promise.reject(new Error("storage down")) : Promise.resolve(stored),
    setItem: () => Promise.resolve(),
    removeItem: () => Promise.resolve(),
  };
  return storage;
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

function useLocaleReadyHarness(storage: KeyValueStorage) {
  const isReady = useLocaleReady(storage);
  const effect = hookReact.__effects.at(-1);
  const setter = hookReact.__setters.at(-1);
  return { isReady, effect, setter };
}

describe("useLocaleReady", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__effects.length = 0;
    hookReact.__setters.length = 0;
    mockGetLocales.mockReturnValue([{ languageTag: "en-US" }]);
  });

  it("starts not ready before the effect runs", () => {
    const harness = useLocaleReadyHarness(storageDouble(null));
    expect(harness.isReady).toBe(false);
  });

  it("activates the stored choice ahead of the device locales and flips ready", async () => {
    const storage = storageDouble("en-XA");
    const readSpy = jest.spyOn(storage, "getItem");
    const harness = useLocaleReadyHarness(storage);
    harness.effect?.();
    await flush();
    expect(readSpy).toHaveBeenCalledWith(LOCALE_STORAGE_KEY);
    expect(i18n.locale).toBe("en-XA");
    expect(harness.setter).toHaveBeenCalledWith(true);
  });

  it("falls back to the device locales when the stored-choice read fails", async () => {
    mockGetLocales.mockReturnValue([{ languageTag: "en-GB" }]);
    const harness = useLocaleReadyHarness(storageDouble(null, true));
    harness.effect?.();
    await flush();
    expect(i18n.locale).toBe("en-US");
    expect(harness.setter).toHaveBeenCalledWith(true);
  });

  it("uses the device locales when no choice is stored", async () => {
    mockGetLocales.mockReturnValue([{ languageTag: "en-XA" }]);
    const harness = useLocaleReadyHarness(storageDouble(null));
    harness.effect?.();
    await flush();
    expect(i18n.locale).toBe("en-XA");
    expect(harness.setter).toHaveBeenCalledWith(true);
  });
});
