import "./locales/polyfills";
import { useEffect, useMemo, useState } from "react";
import { Linking, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Spinner, TamaguiProvider, YStack } from "tamagui";
import { TabbedShellPage } from "@spudly/ui";
import { createMemorizeStore, type MemorizeStore } from "@memorize/core";
import { I18nProvider } from "@lingui/react";
import { getLocales } from "expo-localization";

import Alegreya from "../assets/fonts/Alegreya.ttf";
import Raleway from "../assets/fonts/Raleway.ttf";

import { appStorage, dataSourceFor } from "./lib";
import { appTamaguiConfig } from "./tamaguiConfig";
import { activateForDevice, i18n, LOCALE_STORAGE_KEY } from "./locales/i18n";
import DrillScreen from "./screens/DrillScreen";
import { shellTabs } from "./shellTabs";
import { isTab, type Tab } from "./tabs";

const styles = StyleSheet.create({ safeArea: { flex: 1 } });


/**
 * The canonical drill destination on native (DS #425):
 * `memorize://drill/<id>`. MyVersesPage rows link here (the DS
 * Button href form opens the href through the platform link
 * path); the host handles the deep link and opens the drill
 * screen for that verse. Returns null for every other URL.
 */
function drillIdFromUrl(url: string): string | null {
  const match = /^memorize:\/\/drill\/([^/?#]+)\/?$/.exec(url);
  if (!match?.[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export default function App() {
  // @spudly/ui names Raleway as the UI font for every theme
  // (design-system #65); it is not a stock font, so the app bundles
  // the variable font and registers it under the exact name
  // "Raleway" — numeric weights resolve against the one family.
  // The Quiet Dawn theme additionally names Alegreya for verse
  // text (design-system #66), bundled and registered the same
  // way under its exact name "Alegreya" (#127).
  const [fontsLoaded] = useFonts({ Raleway, Alegreya });
  const store: MemorizeStore = useMemo(() => createMemorizeStore(appStorage), []);
  const [, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  const [localeReady, setLocaleReady] = useState(false);
  const [tab, setTab] = useState<Tab>("verses");
  const [drillingId, setDrillingId] = useState<string | null>(null);

  // Locale activation (#110): stored choice (AsyncStorage) >
  // device locales (expo-localization) > en-US. Rendering gates on
  // it below so the first paint is already localized.
  useEffect(() => {
    void (async () => {
      try {
        let stored: string | null = null;
        try {
          stored = await appStorage.getItem(LOCALE_STORAGE_KEY);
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
    })();
  }, []);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => { setTick((t) => t + 1); });
    void store.ready.then(() => { setReady(true); });
    return unsubscribe;
  }, [store]);

  // Canonical drill deep links: cold start (initial URL) and
  // warm opens (URL events) both land on the verse's drill.
  useEffect(() => {
    let cancelled = false;
    void Linking.getInitialURL().then((url) => {
      if (!cancelled && url) {
        const id = drillIdFromUrl(url);
        if (id) {
          setDrillingId(id);
        }
      }
    });
    const subscription = Linking.addEventListener("url", (event) => {
      const id = drillIdFromUrl(event.url);
      if (id) {
        setDrillingId(id);
      }
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  const dataSource = useMemo(() => dataSourceFor(), []);

  if (!ready || !fontsLoaded || !localeReady) {
    return (
      <I18nProvider i18n={i18n}>
        <TamaguiProvider config={appTamaguiConfig} defaultTheme="light">
          <SafeAreaView style={styles.safeArea}>
            <YStack flex={1} alignItems="center" justifyContent="center" padding="$4">
              <Spinner size="large" />
            </YStack>
          </SafeAreaView>
        </TamaguiProvider>
      </I18nProvider>
    );
  }

  // The shell frame is the DS TabbedShellPage (web host: #100; the
  // native host adopts it here as the #132 noPageStyling burn-down —
  // the hand-rolled TabButton's Tamagui import and inline styles
  // were the rule's only in-scope violations). Screens pass in as
  // tab content; the drill screen is the override surface.
  const tabs = shellTabs(store, dataSource);

  const handleTabSelect = (tabId: string): void => {
    if (!isTab(tabId)) {
      return;
    }
    setTab(tabId);
    setDrillingId(null);
  };

  return (
    <I18nProvider i18n={i18n}>
      <TamaguiProvider config={appTamaguiConfig} defaultTheme="light">
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="auto" />
          <TabbedShellPage
            title={i18n._({ id: "app.title", message: "Memorize" })}
            tabsLabel={i18n._({ id: "app.tabsLabel", message: "Memorize sections" })}
            tabs={tabs}
            activeTabId={drillingId ? null : tab}
            onTabSelect={handleTabSelect}
            contentKey={drillingId ?? tab}
          >
            {drillingId ? (
              // Keyed by the verse id: a warm drill link for a different
              // verse must remount the screen, not carry the previous
              // verse's round/peeks state into the new verse's drill.
              <DrillScreen
                key={drillingId}
                store={store}
                verseId={drillingId}
                onBack={() => { setDrillingId(null); }}
              />
            ) : undefined}
          </TabbedShellPage>
        </SafeAreaView>
      </TamaguiProvider>
    </I18nProvider>
  );
}
