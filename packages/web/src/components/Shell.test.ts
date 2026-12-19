/**
 * Shell tests for the web host (#199), in the web package's
 * node:test style with the module-mock pattern: the shell is
 * called directly and the AppShellPage element it returns is
 * inspected. The client's AppShellPage, the AuthSurface, and the
 * VersesTab are doubled by stand-ins, the AuthProvider module is
 * doubled behind a configurable fake auth state, and the gospel
 * module (which reads Vite's import.meta.env at load) is doubled
 * with a configurable demo flag — while the tab table, the header
 * actions, the real `buildShellFooter`, and the drill / auth
 * override selection run for real. The lazy tab views are not
 * rendered (rendering one would suspend on its dynamic import);
 * their dispatch contract — which lazy component, with which
 * props — is what this host module owns.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import type { AppShellPageAction } from "@emindray/client/AppShellPage";
import type { MemorizeStore, ScriptureDataSource, SyncController } from "@emindray/client";

import type { AuthRoute } from "../auth/AuthSurface";
import type { Tab } from "../lib/tabRouting";

// --- Stand-ins -----------------------------------------------------------

function AppShellPageStub(): null {
  return null;
}
function AuthSurfaceStub(): null {
  return null;
}
function VersesTabStub(): null {
  return null;
}

type AuthState = {
  session: { user: { email: string | null } } | null;
  isLoading: boolean;
};

let authState: AuthState = { session: null, isLoading: false };
let demoFlag = true;

mock.module("@emindray/client/AppShellPage", {
  exports: { AppShellPage: AppShellPageStub },
});
mock.module("../auth/AuthProvider.tsx", {
  exports: { useAuth: () => authState },
});
mock.module("../auth/AuthSurface.tsx", {
  exports: { default: AuthSurfaceStub },
});
mock.module("../lib/gospel.ts", {
  exports: { isDemoDataSource: () => demoFlag },
});
mock.module("./VersesTab.tsx", {
  exports: { default: VersesTabStub },
});

const { default: Shell } = await import("./Shell");

type TestElement = { type: unknown; props: Record<string, unknown> & { children?: unknown } };

const fakeStore = { marker: "store" } as unknown as MemorizeStore;
const fakeDataSource = { marker: "dataSource" } as unknown as ScriptureDataSource;
const fakeController = { marker: "controller" } as unknown as SyncController;

const openedTabs: Tab[] = [];
const openedAuth: AuthRoute[] = [];
let drillCloseCount = 0;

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

const baseProps: ShellProps = {
  store: fakeStore,
  dataSource: fakeDataSource,
  syncController: fakeController,
  tab: "verses",
  drillingId: null,
  authRoute: null,
  onOpenTab: (tab: Tab): void => {
    openedTabs.push(tab);
  },
  onOpenAuth: (route: AuthRoute): void => {
    openedAuth.push(route);
  },
  onCloseDrill: (): void => {
    drillCloseCount += 1;
  },
};

const renderShell = (overrides: Partial<ShellProps> = {}): TestElement => {
  const element = Shell({ ...baseProps, ...overrides }) as unknown as TestElement;
  assert.equal(element.type, AppShellPageStub, "the shell renders exactly the DS app-shell page");
  return element;
};

type TabProp = {
  id: string;
  type: string;
  label: string;
  href: string;
  content: TestElement;
};

const tabsOf = (element: TestElement): TabProp[] => element.props.tabs as TabProp[];

await test("the shell renders the four tabs in order with their labels, hrefs, and host props", () => {
  authState = { session: null, isLoading: false };
  demoFlag = true;
  const element = renderShell();
  assert.equal(element.props.brandLabel, "Emindray");
  assert.equal(element.props.navLabel, "Emindray sections");
  assert.equal(element.props.activeTabId, "verses");
  assert.equal("contentKey" in element.props, false, "no content key on a plain tab");

  const tabs = tabsOf(element);
  assert.deepEqual(
    tabs.map(({ id, type, label, href }) => ({ id, type, label, href })),
    [
      { id: "verses", type: "verses", label: "My verses", href: "/" },
      { id: "search", type: "find", label: "Search", href: "/search" },
      { id: "review", type: "review", label: "Review", href: "/review" },
      { id: "settings", type: "settings", label: "Settings", href: "/settings" },
    ],
  );

  const [verses, search, review, settings] = tabs as [TabProp, TabProp, TabProp, TabProp];
  assert.equal(verses.content.type, VersesTabStub, "the verses tab renders eagerly (the landing view)");
  assert.equal(verses.content.props.store, fakeStore);
  for (const lazyTab of [search, review, settings]) {
    assert.equal(
      (lazyTab.content.type as { $$typeof?: symbol }).$$typeof,
      Symbol.for("react.lazy"),
      `the ${lazyTab.id} tab is code-split via lazy()`,
    );
  }
  assert.equal(search.content.props.store, fakeStore);
  assert.equal(search.content.props.dataSource, fakeDataSource);
  assert.equal(search.content.props.usingDemo, true, "the demo flag crosses from the gospel module");
  assert.equal(review.content.props.store, fakeStore);
  assert.equal(settings.content.props.store, fakeStore);
  assert.equal(settings.content.props.syncController, fakeController);
  assert.equal(element.props.children, undefined, "no override covers a plain tab");
});

await test("while the session restore settles, no header actions render", () => {
  authState = { session: null, isLoading: true };
  const element = renderShell();
  assert.equal("actions" in element.props, false, "the actions prop is omitted entirely while loading");
});

await test("signed out, the header carries sign-in / create-account actions that open the auth routes", () => {
  authState = { session: null, isLoading: false };
  openedAuth.length = 0;
  const actions = renderShell().props.actions as AppShellPageAction[];
  assert.deepEqual(
    actions.map(({ id, label }) => ({ id, label })),
    [
      { id: "sign-in", label: "Sign in" },
      { id: "sign-up", label: "Create account" },
    ],
  );
  actions[0]?.onPress?.();
  actions[1]?.onPress?.();
  assert.deepEqual(openedAuth, ["sign-in", "sign-up"]);
});

await test("signed in, the single account action names the user and opens settings; a null email falls back to Account", () => {
  openedTabs.length = 0;
  authState = { session: { user: { email: "ada@example.com" } }, isLoading: false };
  const actions = renderShell().props.actions as AppShellPageAction[];
  assert.equal(actions.length, 1);
  const accountAction = actions[0];
  assert.ok(accountAction);
  assert.equal(accountAction.id, "account");
  assert.equal(accountAction.label, "ada@example.com");
  accountAction.onPress?.();
  assert.deepEqual(openedTabs, ["settings"]);

  authState = { session: { user: { email: null } }, isLoading: false };
  const fallback = renderShell().props.actions as AppShellPageAction[];
  assert.equal(fallback[0]?.label, "Account", "a session user with no email gets the generic label");
});

await test("the footer is built from the tabs and the signed-in state", () => {
  authState = { session: null, isLoading: false };
  const signedOut = renderShell().props.footer as {
    columns: { title: string; links: { label: string; href: string }[] }[];
  };
  const accountColumn = signedOut.columns.find((column) => column.title === "Account");
  assert.deepEqual(accountColumn?.links, [
    { label: "Sign in", href: "/sign-in" },
    { label: "Create account", href: "/sign-up" },
  ]);

  authState = { session: { user: { email: "ada@example.com" } }, isLoading: false };
  const signedIn = renderShell().props.footer as typeof signedOut;
  const signedInAccount = signedIn.columns.find((column) => column.title === "Account");
  assert.deepEqual(signedInAccount?.links, [{ label: "Settings", href: "/settings" }]);
});

await test("drilling renders the lazy drill view as the override, clears the active tab, and keys the content", () => {
  authState = { session: null, isLoading: false };
  drillCloseCount = 0;
  const element = renderShell({ drillingId: "v-42" });
  assert.equal(element.props.activeTabId, null);
  assert.equal(element.props.contentKey, "drill:v-42");
  const override = element.props.children as TestElement;
  assert.ok(override, "the drill override renders");
  assert.equal(
    (override.type as { $$typeof?: symbol }).$$typeof,
    Symbol.for("react.lazy"),
    "the drill view is code-split via lazy()",
  );
  assert.equal(override.props.store, fakeStore);
  assert.equal(override.props.verseId, "v-42");
  (override.props.onBack as () => void)();
  assert.equal(drillCloseCount, 1, "the drill's back press reaches onCloseDrill");
});

await test("an auth route renders the auth surface as the override, and closing it reopens the current tab", () => {
  authState = { session: null, isLoading: false };
  openedTabs.length = 0;
  const element = renderShell({ tab: "search", authRoute: "sign-in" });
  assert.equal(element.props.activeTabId, null);
  assert.equal(element.props.contentKey, "auth:sign-in");
  const override = element.props.children as TestElement;
  assert.ok(override, "the auth override renders");
  assert.equal(override.type, AuthSurfaceStub);
  assert.equal(override.props.route, "sign-in");
  (override.props.onClose as () => void)();
  assert.deepEqual(openedTabs, ["search"], "closing the surface reopens the tab underneath it");
});

await test("the auth override wins over the drill override when both are set", () => {
  authState = { session: null, isLoading: false };
  const element = renderShell({ drillingId: "v-1", authRoute: "sign-up" });
  const override = element.props.children as TestElement;
  assert.equal(override.type, AuthSurfaceStub);
  assert.equal(element.props.contentKey, "auth:sign-up");
});
