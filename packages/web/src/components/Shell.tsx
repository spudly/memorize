import { lazy, type FC } from "react";
import { AppShellPage, type AppShellPageTab } from "@emindray/client/AppShellPage";
import type { AppShellPageAction } from "@spudly/ui";
import {
  type MemorizeStore,
  type ScriptureDataSource,
  type SyncController,
} from "@emindray/client";

import { useAuth } from "../auth/AuthProvider";
import AuthSurface, { type AuthRoute } from "../auth/AuthSurface";
import { isDemoDataSource } from "../lib/gospel";
import { TAB_HREFS, type Tab } from "../lib/tabRouting";
import { i18n } from "../locales/i18n";

import { buildShellFooter } from "./shellFooter";
import VersesTab from "./VersesTab";

// Code-split the non-initial surfaces (memorize#54, Option B): the verses tab
// is the landing view and stays in the initial chunk; drill, search, review
// and settings load on first navigation to them. The lazy components are
// passed into the shell as tab content / the drill override; the DS shell's
// internal LazySlot wraps them with its chunk-error boundary and Suspense,
// so this host never imports the boundary (memorize#100).
const DrillView = lazy(() => import("./DrillView"));
const ReviewTab = lazy(() => import("./ReviewTab"));
const SearchTab = lazy(() => import("./SearchTab"));
const SettingsTab = lazy(() => import("./SettingsTab"));

type Props = {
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
 * The shell subtree (#199): rendered inside AuthProvider so
 * it can read the auth state the header and footer are built
 * from. Signed out, the header carries Sign in / Create
 * account actions and the footer's Account column links to
 * the auth paths; signed in, the header's account action
 * names the signed-in user (and leads to Settings, where
 * sign-out lives). While the session restore settles, no
 * header actions render. No header search (Stephen,
 * 2026-12-10): Search stays a tab.
 */
const Shell: FC<Props> = ({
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
      type: "verses",
      label: i18n._({ id: "tab.myVerses", message: "My verses" }),
      href: TAB_HREFS.verses,
      content: <VersesTab store={store} />,
    },
    {
      id: "search",
      type: "find",
      label: i18n._({ id: "tab.search", message: "Search" }),
      href: TAB_HREFS.search,
      content: <SearchTab store={store} dataSource={dataSource} usingDemo={isDemoDataSource()} />,
    },
    {
      id: "review",
      type: "review",
      label: i18n._({ id: "tab.review", message: "Review" }),
      href: TAB_HREFS.review,
      content: <ReviewTab store={store} />,
    },
    {
      id: "settings",
      type: "settings",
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

  const footer = buildShellFooter(tabs, session !== null);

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

export default Shell;
