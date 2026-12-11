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
import { useAnchorRouting } from "./lib/useAnchorRouting";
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
  // The Privacy Policy (#200) is a standalone public page, not a
  // shell surface: /privacy renders the DS LegalDocumentPage,
  // which owns its own frame and landmarks.
  const [privacyOpen, setPrivacyOpen] = useState<boolean>(
    () => window.location.pathname.replace(/\/$/, "") === "/privacy",
  );
  // The Terms of Service (#201) is likewise a standalone public
  // page: /terms renders the DS LegalDocumentPage.
  const [termsOpen, setTermsOpen] = useState<boolean>(
    () => window.location.pathname.replace(/\/$/, "") === "/terms",
  );
  // The Consent Preferences page (#202) is likewise a
  // standalone public page: /privacy/consent renders the DS
  // LegalDocumentPage.
  const [consentOpen, setConsentOpen] = useState<boolean>(
    () => window.location.pathname.replace(/\/$/, "") === "/privacy/consent",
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
      setPrivacyOpen(window.location.pathname.replace(/\/$/, "") === "/privacy");
      setTermsOpen(window.location.pathname.replace(/\/$/, "") === "/terms");
      setConsentOpen(window.location.pathname.replace(/\/$/, "") === "/privacy/consent");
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
    setPrivacyOpen(false);
    setTermsOpen(false);
    setConsentOpen(false);
    if (window.location.pathname !== TAB_HREFS[next]) {
      window.history.pushState({}, "", TAB_HREFS[next]);
    }
  };

  const openAuth = (route: AuthRoute): void => {
    setAuthRoute(route);
    setDrillingId(null);
    setPrivacyOpen(false);
    setTermsOpen(false);
    setConsentOpen(false);
    const path = `/${route}`;
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
  };

  // The shell's nav items, brand, and footer links are real
  // anchors (#199/#248): in-app clicks on the tab and auth
  // paths are intercepted so following one stays in-page.
  const openPrivacy = (): void => {
    setPrivacyOpen(true);
    setTermsOpen(false);
    setConsentOpen(false);
    setDrillingId(null);
    setAuthRoute(null);
    if (window.location.pathname !== "/privacy") {
      window.history.pushState({}, "", "/privacy");
    }
  };

  const openTerms = (): void => {
    setTermsOpen(true);
    setPrivacyOpen(false);
    setConsentOpen(false);
    setDrillingId(null);
    setAuthRoute(null);
    if (window.location.pathname !== "/terms") {
      window.history.pushState({}, "", "/terms");
    }
  };

  const openConsent = (): void => {
    setConsentOpen(true);
    setPrivacyOpen(false);
    setTermsOpen(false);
    setDrillingId(null);
    setAuthRoute(null);
    if (window.location.pathname !== "/privacy/consent") {
      window.history.pushState({}, "", "/privacy/consent");
    }
  };

  useAnchorRouting(openTab, openAuth, openPrivacy, openTerms, openConsent);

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
          {privacyOpen ? (
            <PrivacyPolicyPage />
          ) : termsOpen ? (
            <TermsOfServicePage />
          ) : consentOpen ? (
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
