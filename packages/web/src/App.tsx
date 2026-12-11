import { useEffect, useMemo, useState, type FC } from "react";
import { Spinner, TamaguiProvider, Text, YStack } from "tamagui";
import { createMemorizeStore, type MemorizeStore } from "@emindray/client";
import { I18nProvider } from "@lingui/react";

import { webTamaguiConfig } from "./tamaguiConfig";
import { AuthProvider } from "./auth/AuthProvider";
import { authRouteFromPath, type AuthRoute } from "./auth/AuthSurface";
import Shell from "./components/Shell";
import ConsentPreferencesPage from "./pages/ConsentPreferencesPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsOfServicePage from "./pages/TermsOfServicePage";
import { dataSourceFor } from "./lib/gospel";
import { webStorage } from "./lib/storage";
import { TAB_HREFS, drillIdFromPath, tabFromPath, type Tab } from "./lib/tabRouting";
import {
  LEGAL_PATHS,
  legalPageFromPath,
  useAnchorRouting,
  type LegalPage,
} from "./lib/useAnchorRouting";
import { useSyncController } from "./lib/useSyncController";
import { i18n } from "./locales/i18n";

type Props = Record<string, never>;

const App: FC<Props> = () => {
  const store: MemorizeStore = useMemo(() => createMemorizeStore(webStorage), []);
  const [, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>(() => tabFromPath(window.location.pathname) ?? "verses");
  const [drillingId, setDrillingId] = useState<string | null>(() =>
    drillIdFromPath(window.location.pathname),
  );
  const [authRoute, setAuthRoute] = useState<AuthRoute | null>(() =>
    authRouteFromPath(window.location.pathname),
  );
  // The legal pages (#200/#201/#202) are standalone public
  // pages, not shell surfaces: each renders the DS
  // LegalDocumentPage, which owns its own frame and landmarks.
  const [legalPage, setLegalPage] = useState<LegalPage | null>(() =>
    legalPageFromPath(window.location.pathname),
  );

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

  // Keep the open surface in sync with the URL: tab paths, drill
  // links, and auth paths are real navigations, and Back/Forward
  // move through them like any other route.
  useEffect(() => {
    const onPopState = (): void => {
      setDrillingId(drillIdFromPath(window.location.pathname));
      setAuthRoute(authRouteFromPath(window.location.pathname));
      setLegalPage(legalPageFromPath(window.location.pathname));
      const pathTab = tabFromPath(window.location.pathname);
      if (pathTab !== null) {
        setTab(pathTab);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const dataSource = useMemo(() => dataSourceFor(), []);

  // Sync (#149 T3): sign-in / mutation / foreground triggers.
  const syncController = useSyncController(store);

  const openTab = (next: Tab): void => {
    setTab(next);
    setDrillingId(null);
    setAuthRoute(null);
    setLegalPage(null);
    if (window.location.pathname !== TAB_HREFS[next]) {
      window.history.pushState({}, "", TAB_HREFS[next]);
    }
  };

  const openAuth = (route: AuthRoute): void => {
    setAuthRoute(route);
    setDrillingId(null);
    setLegalPage(null);
    const path = `/${route}`;
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
  };

  // The shell's nav items, brand, and footer links are real
  // anchors (#199/#248): in-app clicks on the tab and auth
  // paths are intercepted so following one stays in-page.
  const openLegal = (page: LegalPage): void => {
    setLegalPage(page);
    setDrillingId(null);
    setAuthRoute(null);
    const path = LEGAL_PATHS[page];
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
  };

  useAnchorRouting({ onOpenTab: openTab, onOpenAuth: openAuth, onOpenLegal: openLegal });

  if (!ready) {
    return (
      <I18nProvider i18n={i18n}>
        <TamaguiProvider config={webTamaguiConfig} defaultTheme="light">
          <YStack flex={1} alignItems="center" justifyContent="center" gap="$3" padding="$4">
            <Spinner
              size="large"
              accessibilityLabel={i18n._({ id: "app.loading", message: "Loading Emindray" })}
            />
            <Text>{i18n._({ id: "app.loading", message: "Loading Emindray" })}</Text>
          </YStack>
        </TamaguiProvider>
      </I18nProvider>
    );
  }

  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <TamaguiProvider config={webTamaguiConfig} defaultTheme="light">
          {legalPage === "privacy" ? (
            <PrivacyPolicyPage />
          ) : legalPage === "terms" ? (
            <TermsOfServicePage />
          ) : legalPage === "consent" ? (
            <ConsentPreferencesPage />
          ) : (
            <Shell
            store={store}
            dataSource={dataSource}
            syncController={syncController}
            tab={tab}
            drillingId={drillingId}
            authRoute={authRoute}
            onOpenTab={openTab}
            onOpenAuth={openAuth}
              onCloseDrill={() => {
                openTab(tab);
              }}
            />
          )}
        </TamaguiProvider>
      </AuthProvider>
    </I18nProvider>
  );
};

export default App;
