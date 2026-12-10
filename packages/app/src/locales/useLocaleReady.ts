import { useEffect, useState } from "react";
import { getLocales } from "expo-localization";
import type { KeyValueStorage } from "@emindray/client";

import { activateForDevice, LOCALE_STORAGE_KEY } from "./i18n";

/**
 * Locale activation (#110): stored choice (AsyncStorage) > device
 * locales (expo-localization) > en-US. Returns false until the
 * activation attempt has settled, so the caller can gate rendering
 * on it and the first paint is already localized.
 */
export function useLocaleReady(storage: KeyValueStorage): boolean {
  const [localeReady, setLocaleReady] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        let stored: string | null = null;
        try {
          stored = await storage.getItem(LOCALE_STORAGE_KEY);
        } catch {
          // A failed stored-choice read must not skip device-locale
          // negotiation — fall through with no stored choice.
        }
        await activateForDevice({
          stored,
          deviceLocales: getLocales().map((locale) => locale.languageTag),
        });
      } catch {
        // A failed locale read/activation must not hang the app on
        // the loading gate: the singleton is already activated with
        // the en-US default, so fall through and render with it.
      } finally {
        setLocaleReady(true);
      }
    })().catch(() => {
      // The async body above already handles every failure path
      // (and its finally still flips localeReady); this handler
      // only keeps the fire-and-forget call from floating.
    });
  }, [storage]);
  return localeReady;
}
