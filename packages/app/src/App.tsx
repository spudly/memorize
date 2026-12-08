import "./locales/polyfills";
import { useEffect, useMemo, useState, type FC, type ReactNode } from "react";
import { Linking, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Spinner, TamaguiProvider, YStack } from "tamagui";
import { TabbedShellPage } from "@spudly/ui";
import { createMemorizeStore, type MemorizeStore } from "@emindray/core";
import { I18nProvider } from "@lingui/react";
import { getLocales } from "expo-localization";

import Alegreya from "../assets/fonts/Alegreya.ttf";
import Raleway from "../assets/fonts/Raleway.ttf";

import { AuthProvider } from "./auth/AuthProvider";
import { routeAuthUrl, type AuthRoute } from "./auth/authLink";
import { routeDrillUrl } from "./drillLink";
import { appStorage, dataSourceFor } from "./lib";
import { appTamaguiConfig } from "./tamaguiConfig";
import { activateForDevice, i18n, LOCALE_STORAGE_KEY } from "./locales/i18n";
import DrillScreen from "./screens/DrillScreen";
import ForgotPasswordScreen from "./screens/ForgotPasswordScreen";
import ResetPasswordScreen from "./screens/ResetPasswordScreen";
import SignInScreen from "./screens/SignInScreen";
import SignUpScreen from "./screens/SignUpScreen";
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
  const [localeReady, setLocaleReady] = useState(false);
  const [tab, setTab] = useState<Tab>("verses");
  const [drillingId, setDrillingId] = useState<string | null>(null);
  const [authRoute, setAuthRoute] = useState<AuthRoute | null>(null);

  // Locale activation (#110): stored choice (AsyncStorage) >
  // device locales (expo-localization) > en-US. Rendering gates on
  // it below so the first paint is already localized.
  useEffect(() => {
    (async () => {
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
    })().catch(() => {
      // The async body above already handles every failure path
      // (and its finally still flips localeReady); this handler
      // only keeps the fire-and-forget call from floating.
    });
  }, []);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => { setTick((t) => t + 1); });
    store.ready.then(
      () => { setReady(true); },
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
  // link closes it back to the Settings tab.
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
    setAuthRoute(null);
  };

  const closeAuth = (): void => {
    setAuthRoute(null);
  };

  // The auth override surface (#149 T2): an auth deep link replaces
  // the tab content the way a drill link does, inside the same shell.
  const renderAuthSurface = (route: AuthRoute): ReactNode => {
    switch (route) {
      case "sign-in":
        return <SignInScreen onSignedIn={closeAuth} />;
      case "sign-up":
        return <SignUpScreen onSignedIn={closeAuth} />;
      case "forgot-password":
        return <ForgotPasswordScreen />;
      case "reset-password":
        return <ResetPasswordScreen />;
    }
  };

  const authSurface = authRoute ? renderAuthSurface(authRoute) : null;

  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <TamaguiProvider config={appTamaguiConfig} defaultTheme="light">
          <SafeAreaView style={styles.safeArea}>
            <StatusBar style="auto" />
            <TabbedShellPage
            title={i18n._({ id: "app.title", message: "Emindray" })}
            tabsLabel={i18n._({ id: "app.tabsLabel", message: "Emindray sections" })}
            tabs={tabs}
            activeTabId={drillingId || authRoute ? null : tab}
            onTabSelect={handleTabSelect}
            contentKey={authRoute ?? drillingId ?? tab}
          >
            {authSurface ?? (drillingId ? (
              // Keyed by the verse id: a warm drill link for a different
              // verse must remount the screen, not carry the previous
              // verse's round/peeks state into the new verse's drill.
              <DrillScreen
                key={drillingId}
                store={store}
                verseId={drillingId}
                onBack={() => { setDrillingId(null); }}
              />
            ) : undefined)}
            </TabbedShellPage>
          </SafeAreaView>
        </TamaguiProvider>
      </AuthProvider>
    </I18nProvider>
  );
};

export default App;
