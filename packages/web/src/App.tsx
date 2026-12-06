import { lazy, useEffect, useMemo, useState, type FC } from "react";
import { Spinner, TamaguiProvider, Text, YStack } from "tamagui";
import { TabbedShellPage, type TabbedShellPageTab } from "@spudly/ui";
import { createMemorizeStore, type MemorizeStore } from "@memorize/core";
import { I18nProvider } from "@lingui/react";

import { webTamaguiConfig } from "./tamaguiConfig";
import VersesTab from "./components/VersesTab";
import { dataSourceFor, isDemoDataSource } from "./lib/gospel";
import { webStorage } from "./lib/storage";
import { i18n } from "./locales/i18n";

// Code-split the non-initial surfaces (memorize#54, Option B): the verses tab
// is the landing view and stays in the initial chunk; drill, search, review
// and settings load on first navigation to them. The lazy components are
// passed into TabbedShellPage as tab content / the drill override; the
// frame's internal LazySlot wraps them with its chunk-error boundary
// and Suspense, so this host never imports the boundary (memorize#100).
const DrillView = lazy(() => import("./components/DrillView"));
const ReviewTab = lazy(() => import("./components/ReviewTab"));
const SearchTab = lazy(() => import("./components/SearchTab"));
const SettingsTab = lazy(() => import("./components/SettingsTab"));

type Tab = "verses" | "search" | "review" | "settings";

const TAB_IDS: Tab[] = ["verses", "search", "review", "settings"];

/** Whether a TabbedShellPage tab id names one of this host's tabs. */
function isTab(value: string): value is Tab {
  return (TAB_IDS as string[]).includes(value);
}

/**
 * The canonical drill destination on web (DS #425): `/drill/:id`.
 * MyVersesPage rows link here; the host parses the path on load
 * (and on history navigation) and opens the drill session for
 * that verse. Returns null for every other path.
 */
function drillIdFromPath(pathname: string): string | null {
  const match = /^\/drill\/([^/]+)\/?$/.exec(pathname);
  if (!match?.[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

type Props = Record<string, never>;

const App: FC<Props> = () => {
  const store: MemorizeStore = useMemo(() => createMemorizeStore(webStorage), []);
  const [, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("verses");
  const [drillingId, setDrillingId] = useState<string | null>(() =>
    drillIdFromPath(window.location.pathname),
  );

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

  // Keep the open drill in sync with the URL: a Drill link is a
  // real navigation to /drill/:id, and Back/Forward move through
  // it like any other route.
  useEffect(() => {
    const onPopState = (): void => {
      setDrillingId(drillIdFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => { window.removeEventListener("popstate", onPopState); };
  }, []);

  const dataSource = useMemo(() => dataSourceFor(), []);

  const closeDrill = (): void => {
    setDrillingId(null);
    if (drillIdFromPath(window.location.pathname) !== null) {
      window.history.pushState({}, "", "/");
    }
  };

  const handleTabChange = (next: string): void => {
    if (!isTab(next)) {
      return;
    }
    setTab(next);
    closeDrill();
  };

  if (!ready) {
    return (
      <I18nProvider i18n={i18n}>
        <TamaguiProvider config={webTamaguiConfig} defaultTheme="light">
          <YStack flex={1} alignItems="center" justifyContent="center" gap="$3" padding="$4">
            <Spinner
              size="large"
              accessibilityLabel={i18n._({ id: "app.loading", message: "Loading Memorize" })}
            />
            <Text>{i18n._({ id: "app.loading", message: "Loading Memorize" })}</Text>
          </YStack>
        </TamaguiProvider>
      </I18nProvider>
    );
  }

  const tabs: TabbedShellPageTab[] = [
    {
      id: "verses",
      label: i18n._({ id: "tab.myVerses", message: "My verses" }),
      content: <VersesTab store={store} />,
    },
    {
      id: "search",
      label: i18n._({ id: "tab.search", message: "Search" }),
      content: <SearchTab store={store} dataSource={dataSource} usingDemo={isDemoDataSource()} />,
    },
    {
      id: "review",
      label: i18n._({ id: "tab.review", message: "Review" }),
      content: <ReviewTab store={store} />,
    },
    {
      id: "settings",
      label: i18n._({ id: "tab.settings", message: "Settings" }),
      content: <SettingsTab />,
    },
  ];

  return (
    <I18nProvider i18n={i18n}>
      <TamaguiProvider config={webTamaguiConfig} defaultTheme="light">
        <TabbedShellPage
          title={i18n._({ id: "app.title", message: "Memorize" })}
          tabsLabel={i18n._({ id: "app.tabsLabel", message: "Memorize sections" })}
          tabs={tabs}
          activeTabId={drillingId ? null : tab}
          onTabSelect={handleTabChange}
        >
          {drillingId ? (
            <DrillView store={store} verseId={drillingId} onBack={closeDrill} />
          ) : undefined}
        </TabbedShellPage>
      </TamaguiProvider>
    </I18nProvider>
  );
};

export default App;
