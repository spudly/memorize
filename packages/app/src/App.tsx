import "./locales/polyfills";
import { useEffect, useMemo, useState, type FC } from "react";
import { Linking, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Spinner, TamaguiProvider, YStack } from "tamagui";
import { VoiceProvider } from "@spudly/ui/voice";
import { AppShellPage } from "@emindray/client/AppShellPage";
import { createMemorizeStore, emindrayVoice, type MemorizeStore } from "@emindray/client";
import { I18nProvider } from "@lingui/react";

import Alegreya from "../assets/fonts/Alegreya.ttf";
import Raleway from "../assets/fonts/Raleway.ttf";

import { AuthProvider } from "./auth/AuthProvider";
import AuthSurface from "./auth/AuthSurface";
import { routeAuthUrl, type AuthRoute } from "./auth/authLink";
import { useSyncController } from "./auth/useSyncController";
import { routeDrillUrl } from "./drillLink";
import { appStorage, dataSourceFor } from "./lib";
import { appTamaguiConfig } from "./tamaguiConfig";
import { i18n } from "./locales/i18n";
import { useLocaleReady } from "./locales/useLocaleReady";
import DrillScreen from "./screens/DrillScreen";
import { shellTabs } from "./shellTabs";
import { isTab, type Tab } from "./tabs";

const styles = StyleSheet.create({ safeArea: { flex: 1 } });

type Props = Record<string, never>;

const App: FC<Props> = () => {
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
  const localeReady = useLocaleReady(appStorage);
  const [tab, setTab] = useState<Tab>("verses");
  const [drillingId, setDrillingId] = useState<string | null>(null);
  const [authRoute, setAuthRoute] = useState<AuthRoute | null>(null);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setTick((t) => t + 1);
    });
    store.ready.then(
      () => {
        setReady(true);
      },
      () => {
        // A failed initial load has no error surface before the
        // store is ready — the loading gate stays up, as before.
      },
    );
    return unsubscribe;
  }, [store]);

  // Canonical drill deep links: cold start (initial URL) and
  // warm opens (URL events) both land on the verse's drill.
  // Auth deep links (#149 T2) ride the same channel: an auth link
  // opens its screen as the override surface, and the settings
  // link closes it back to the Settings tab. Under the shared
  // auth rule (#205), a signed-in auth surface is that same
  // immersive override — never a second shell shape.
  useEffect(() => {
    let cancelled = false;
    const openSettings = (): void => {
      setAuthRoute(null);
      setDrillingId(null);
      setTab("settings");
    };
    Linking.getInitialURL().then(
      (url) => {
        if (!cancelled) {
          routeDrillUrl(url, setDrillingId);
          routeAuthUrl(url, setAuthRoute, openSettings);
        }
      },
      () => {
        // No initial URL could be read — nothing to route; warm
        // "url" events below still route links opened later.
      },
    );
    const subscription = Linking.addEventListener("url", (event) => {
      routeDrillUrl(event.url, setDrillingId);
      routeAuthUrl(event.url, setAuthRoute, openSettings);
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  const dataSource = useMemo(() => dataSourceFor(), []);

  // Sync (#149 T3): sign-in / mutation / foreground triggers.
  const syncController = useSyncController(store);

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

  // The shell frame is AppShellPage (#205, DS #1178/#1181):
  // the one shared shell for both hosts — the native host
  // passes its sections as bottom-tab-bar data (typed tabs in
  // shellTabs) and the DS shell renders its own bottom bar;
  // this host renders no tab bar or header of its own.
  // Screens pass in as tab content; the drill and the auth
  // surfaces are the immersive override (activeTabId null,
  // no tab bar) — the only way a deep flow is modeled.
  const tabs = shellTabs(store, dataSource, syncController);

  const handleTabSelect = (tabId: string): void => {
    if (!isTab(tabId)) {
      return;
    }
    setTab(tabId);
    setDrillingId(null);
    setAuthRoute(null);
  };

  const closeAuth = (): void => {
    setAuthRoute(null);
  };

  const authSurface = authRoute ? <AuthSurface route={authRoute} onClose={closeAuth} /> : null;

  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <TamaguiProvider config={appTamaguiConfig} defaultTheme="light">
          <SafeAreaView style={styles.safeArea}>
            <StatusBar style="auto" />
            {/* @spudly/ui 17.2.0's voice system (DS #539): see the
                web host's note in packages/web/src/main.tsx — the
                host supplies its voice object once at the root or
                useVoice components (Alert, BackLink) throw. */}
            <VoiceProvider voice={emindrayVoice}>
              <AppShellPage
              brandLabel={i18n._({ id: "app.title", message: "Emindray" })}
              navLabel={i18n._({ id: "app.tabsLabel", message: "Emindray sections" })}
              tabs={tabs}
              activeTabId={drillingId || authRoute ? null : tab}
              onTabSelect={handleTabSelect}
              contentKey={authRoute ?? drillingId ?? tab}
            >
              {authSurface ??
                (drillingId ? (
                  // Keyed by the verse id: a warm drill link for a different
                  // verse must remount the screen, not carry the previous
                  // verse's round/peeks state into the new verse's drill.
                  <DrillScreen
                    key={drillingId}
                    store={store}
                    verseId={drillingId}
                    onBack={() => {
                      setDrillingId(null);
                    }}
                  />
                ) : undefined)}
              </AppShellPage>
            </VoiceProvider>
          </SafeAreaView>
        </TamaguiProvider>
      </AuthProvider>
    </I18nProvider>
  );
};

export default App;
