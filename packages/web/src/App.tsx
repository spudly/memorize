import { lazy, useEffect, useMemo, useState, type FC } from "react";
import { Spinner, TamaguiProvider, Text, YStack } from "tamagui";
import { AppShellPage, type AppShellPageTab } from "@emindray/client/AppShellPage";
import type { AppShellPageAction, BigFooterData } from "@spudly/ui";
import {
  createMemorizeStore,
  type MemorizeStore,
  type ScriptureDataSource,
  type SyncController,
} from "@emindray/client";
import { I18nProvider } from "@lingui/react";

import { webTamaguiConfig } from "./tamaguiConfig";
import { AuthProvider, useAuth } from "./auth/AuthProvider";
import AuthSurface, { authRouteFromPath, type AuthRoute } from "./auth/AuthSurface";
import VersesTab from "./components/VersesTab";
import { dataSourceFor, isDemoDataSource } from "./lib/gospel";
import { webStorage } from "./lib/storage";
import { useSyncController } from "./lib/useSyncController";
import { i18n } from "./locales/i18n";

// Code-split the non-initial surfaces (memorize#54, Option B): the verses tab
// is the landing view and stays in the initial chunk; drill, search, review
// and settings load on first navigation to them. The lazy components are
// passed into the shell as tab content / the drill override; the DS shell's
// internal LazySlot wraps them with its chunk-error boundary and Suspense,
// so this host never imports the boundary (memorize#100).
const DrillView = lazy(() => import("./components/DrillView"));
const ReviewTab = lazy(() => import("./components/ReviewTab"));
const SearchTab = lazy(() => import("./components/SearchTab"));
const SettingsTab = lazy(() => import("./components/SettingsTab"));

type Tab = "verses" | "search" | "review" | "settings";

const TAB_IDS: Tab[] = ["verses", "search", "review", "settings"];

/**
 * The tabs' canonical paths (#199): the routed AppShellPage's
 * nav items are real links, so each tab names the path it
 * leads to — My verses is the home destination, the others
 * are root-relative tab paths. The host derives the active
 * tab from the path (on load and on history navigation) and
 * intercepts in-app clicks on these hrefs so a tab switch
 * stays in-page, exactly as it already routes `/drill/:id`
 * and the auth paths by path.
 */
const TAB_HREFS: Record<Tab, string> = {
  verses: "/",
  search: "/search",
  review: "/review",
  settings: "/settings",
};

/** The tab a pathname names, or null for every other path (drill, auth, …). */
function tabFromPath(pathname: string): Tab | null {
  const normalized = pathname.replace(/\/$/, "") || "/";
  for (const tab of TAB_IDS) {
    if (TAB_HREFS[tab] === normalized) {
      return tab;
    }
  }
  return null;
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

type ShellProps = {
  store: MemorizeStore;
  dataSource: ScriptureDataSource;
  syncController: SyncController | null;
  tab: Tab;
  drillingId: string | null;
  authRoute: AuthRoute | null;
  onOpenTab: (tab: Tab) => void;
  onOpenAuth: (route: AuthRoute) => void;
  onCloseDrill: () => void;
};

/**
 * The shell subtree (#199): rendered inside AuthProvider so it
 * can read the auth state the header and footer are built
 * from. Signed out, the header carries Sign in / Create
 * account actions and the footer's Account column links to
 * the auth paths; signed in, the header's account action names
 * the signed-in user (and leads to Settings, where sign-out
 * lives) and the Account column leads to Settings. While the
 * session restore settles, no header actions render.
 *
 * The footer carries only live destinations: the Explore
 * column is the four tab paths, the Account column is the
 * auth state above, and there is NO Legal column yet —
 * Emindray's legal pages land in #200 (/privacy), #201
 * (/terms), and #202 (/privacy/consent), and each legal link
 * lights up here as its page lands (no dead links). No header
 * search (Stephen, 2026-12-10): Search stays a tab.
 */
const Shell: FC<ShellProps> = ({
  store,
  dataSource,
  syncController,
  tab,
  drillingId,
  authRoute,
  onOpenTab,
  onOpenAuth,
  onCloseDrill,
}) => {
  const { session, isLoading } = useAuth();

  const tabs: AppShellPageTab[] = [
    {
      id: "verses",
      label: i18n._({ id: "tab.myVerses", message: "My verses" }),
      href: TAB_HREFS.verses,
      content: <VersesTab store={store} />,
    },
    {
      id: "search",
      label: i18n._({ id: "tab.search", message: "Search" }),
      href: TAB_HREFS.search,
      content: <SearchTab store={store} dataSource={dataSource} usingDemo={isDemoDataSource()} />,
    },
    {
      id: "review",
      label: i18n._({ id: "tab.review", message: "Review" }),
      href: TAB_HREFS.review,
      content: <ReviewTab store={store} />,
    },
    {
      id: "settings",
      label: i18n._({ id: "tab.settings", message: "Settings" }),
      href: TAB_HREFS.settings,
      content: <SettingsTab store={store} syncController={syncController} />,
    },
  ];

  const actions: AppShellPageAction[] | undefined = isLoading
    ? undefined
    : session
      ? [
          {
            id: "account",
            // A session user's email can be null (a Supabase user
            // with no email address); the action label must be a
            // string, so fall back to the generic account name.
            label: session.user.email ?? i18n._({ id: "shell.footerAccount", message: "Account" }),
            onPress: () => {
              onOpenTab("settings");
            },
          },
        ]
      : [
          {
            id: "sign-in",
            label: i18n._({ id: "shell.signIn", message: "Sign in" }),
            onPress: () => {
              onOpenAuth("sign-in");
            },
          },
          {
            id: "sign-up",
            label: i18n._({ id: "shell.signUp", message: "Create account" }),
            onPress: () => {
              onOpenAuth("sign-up");
            },
          },
        ];

  const footer: BigFooterData = {
    brand: { label: i18n._({ id: "app.title", message: "Emindray" }), href: TAB_HREFS.verses },
    columns: [
      {
        title: i18n._({ id: "shell.footerExplore", message: "Explore" }),
        links: tabs.map((tabItem) => ({ label: tabItem.label, href: tabItem.href })),
      },
      {
        title: i18n._({ id: "shell.footerAccount", message: "Account" }),
        links: session
          ? [
              {
                label: i18n._({ id: "tab.settings", message: "Settings" }),
                href: TAB_HREFS.settings,
              },
            ]
          : [
              { label: i18n._({ id: "shell.signIn", message: "Sign in" }), href: "/sign-in" },
              { label: i18n._({ id: "shell.signUp", message: "Create account" }), href: "/sign-up" },
            ],
      },
    ],
    storeLinks: [],
    socialLinks: [],
  };

  const authSurface = authRoute ? (
    <AuthSurface
      route={authRoute}
      onClose={() => {
        onOpenTab(tab);
      }}
    />
  ) : null;

  const override =
    authSurface ??
    (drillingId ? <DrillView store={store} verseId={drillingId} onBack={onCloseDrill} /> : undefined);

  return (
    <AppShellPage
      brandLabel={i18n._({ id: "app.title", message: "Emindray" })}
      navLabel={i18n._({ id: "app.tabsLabel", message: "Emindray sections" })}
      tabs={tabs}
      activeTabId={drillingId || authRoute ? null : tab}
      {...(actions === undefined ? null : { actions })}
      footer={footer}
      {...(authRoute
        ? { contentKey: `auth:${authRoute}` }
        : drillingId
          ? { contentKey: `drill:${drillingId}` }
          : null)}
    >
      {override}
    </AppShellPage>
  );
};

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
    if (window.location.pathname !== TAB_HREFS[next]) {
      window.history.pushState({}, "", TAB_HREFS[next]);
    }
  };

  const openAuth = (route: AuthRoute): void => {
    setAuthRoute(route);
    setDrillingId(null);
    const path = `/${route}`;
    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }
  };

  // The shell's nav items, brand, and footer links are real
  // anchors (#199/#248): intercept in-app clicks on the tab and
  // auth paths so following one stays in-page (pushState + the
  // state above) instead of reloading the app. Modified clicks
  // (new tab / window) and external links keep the browser's
  // default behavior.
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]");
      const href = anchor?.getAttribute("href");
      if (!href?.startsWith("/")) {
        return;
      }
      const pathTab = tabFromPath(href);
      if (pathTab !== null) {
        event.preventDefault();
        openTab(pathTab);
        return;
      }
      const route = authRouteFromPath(href);
      if (route !== null) {
        event.preventDefault();
        openAuth(route);
      }
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  });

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
        </TamaguiProvider>
      </AuthProvider>
    </I18nProvider>
  );
};

export default App;
