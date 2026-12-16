/**
 * App composition tests for the web host, in the web package's
 * node:test style with the module-mock pattern the client/app
 * Jest suites get from jest.mock: the host's heavy or
 * environment-bound collaborators are doubled — tamagui and
 * the shell/pages render as recording stand-ins, the client
 * store factory, the data source, the sync controller and the
 * anchor router are recording fakes, and `../lib/auth`-adjacent
 * modules (which read Vite's import.meta.env at load, something
 * the node runner does not provide) never load — while routing
 * (`./lib/tabRouting`) and the i18n singleton run for real.
 *
 * The contract pinned here is the loading gate a server render
 * can observe: before the store is ready, App renders the
 * loading surface — the Tamagui provider on the web config with
 * the light default theme, a large spinner labelled "Loading
 * Emindray", and that same text — having created the store
 * once over the web storage, resolved the data source, wired
 * the sync controller to the store, probed the path for an
 * auth route, and registered the anchor-routing callbacks.
 * The ready shell is effect-driven (the ready flag flips in a
 * store-ready effect) and needs a DOM renderer, so it is not
 * observable here.
 */
import assert from "node:assert/strict";
import { createElement, Fragment, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import test, { mock } from "node:test";

type StubProps = Record<string, unknown> & { children?: ReactNode };

// --- Recording doubles -------------------------------------------------

const webStorageSentinel = { kind: "web-storage" };
const tamaguiConfigSentinel = { kind: "web-tamagui-config" };
const dataSourceSentinel = { kind: "data-source" };

const fakeStore = {
  subscribe: () => () => undefined,
  ready: Promise.resolve(),
};

const storeCreations: unknown[] = [];
function createMemorizeStore(storage: unknown): typeof fakeStore {
  storeCreations.push(storage);
  return fakeStore;
}

let dataSourceCalls = 0;
function dataSourceFor(): typeof dataSourceSentinel {
  dataSourceCalls += 1;
  return dataSourceSentinel;
}

const syncControllerCalls: unknown[] = [];
function useSyncController(store: unknown): null {
  syncControllerCalls.push(store);
  return null;
}

const authRouteCalls: string[] = [];
function authRouteFromPath(pathname: string): null {
  authRouteCalls.push(pathname);
  return null;
}

type AnchorRoutingArgs = {
  onOpenTab: unknown;
  onOpenAuth: unknown;
  onOpenLegal: unknown;
};
const anchorRoutingCalls: AnchorRoutingArgs[] = [];
function useAnchorRouting(args: AnchorRoutingArgs): void {
  anchorRoutingCalls.push(args);
}

function AuthProviderStub(props: StubProps): ReactNode {
  return props.children;
}

function ShellStub(): null {
  return null;
}

function PageStub(): null {
  return null;
}

let providerProps: StubProps | null = null;
function TamaguiProviderStub(props: StubProps): ReactNode {
  providerProps = props;
  return createElement(Fragment, null, props.children);
}

let spinnerProps: StubProps | null = null;
function SpinnerStub(props: StubProps): ReactNode {
  spinnerProps = props;
  return createElement("span", null, "spinner");
}

function TextStub(props: StubProps): ReactNode {
  return createElement("span", null, props.children);
}

function YStackStub(props: StubProps): ReactNode {
  return createElement("div", null, props.children);
}

mock.module("@emindray/client", {
  exports: { createMemorizeStore },
});
mock.module("tamagui", {
  exports: {
    Spinner: SpinnerStub,
    TamaguiProvider: TamaguiProviderStub,
    Text: TextStub,
    YStack: YStackStub,
  },
});
mock.module("./tamaguiConfig.ts", {
  exports: { webTamaguiConfig: tamaguiConfigSentinel },
});
mock.module("./auth/AuthProvider.tsx", {
  exports: { AuthProvider: AuthProviderStub },
});
mock.module("./auth/AuthSurface.tsx", {
  exports: { authRouteFromPath },
});
mock.module("./components/Shell.tsx", {
  exports: { default: ShellStub },
});
mock.module("./pages/ConsentPreferencesPage.tsx", {
  exports: { default: PageStub },
});
mock.module("./pages/PrivacyPolicyPage.tsx", {
  exports: { default: PageStub },
});
mock.module("./pages/TermsOfServicePage.tsx", {
  exports: { default: PageStub },
});
mock.module("./lib/gospel.ts", {
  exports: { dataSourceFor },
});
mock.module("./lib/storage.ts", {
  exports: { webStorage: webStorageSentinel },
});
mock.module("./lib/useSyncController.ts", {
  exports: { useSyncController },
});
mock.module("./lib/useAnchorRouting.ts", {
  exports: {
    LEGAL_PATHS: {
      consent: "/privacy/consent",
      privacy: "/privacy",
      terms: "/terms",
    },
    legalPageFromPath: () => null,
    useAnchorRouting,
  },
});

// --- Environment ---------------------------------------------------------

const windowStub = {
  location: { pathname: "/search" },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  history: { pushState: () => undefined },
};
(globalThis as { window?: unknown }).window = windowStub;

const { default: App } = await import("./App.tsx");

function resetRecordings(): void {
  storeCreations.length = 0;
  dataSourceCalls = 0;
  syncControllerCalls.length = 0;
  authRouteCalls.length = 0;
  anchorRoutingCalls.length = 0;
  providerProps = null;
  spinnerProps = null;
}

// --- Tests ---------------------------------------------------------------

await test("App is the default-exported root component", () => {
  assert.equal(typeof App, "function");
});

await test("before the store is ready, App renders the loading gate on the web Tamagui config", () => {
  resetRecordings();
  windowStub.location.pathname = "/search";
  const html = renderToString(createElement(App));
  assert.ok(html.includes("Loading Emindray"), html);
  assert.equal(providerProps?.config, tamaguiConfigSentinel);
  assert.equal(providerProps?.defaultTheme, "light");
  assert.equal(spinnerProps?.size, "large");
  assert.equal(spinnerProps?.accessibilityLabel, "Loading Emindray");
});

await test("the render creates the store once over the web storage and wires its collaborators", () => {
  resetRecordings();
  windowStub.location.pathname = "/search";
  renderToString(createElement(App));
  assert.deepEqual(storeCreations, [webStorageSentinel]);
  assert.equal(dataSourceCalls, 1);
  assert.deepEqual(syncControllerCalls, [fakeStore]);
  assert.deepEqual(authRouteCalls, ["/search"]);
  assert.equal(anchorRoutingCalls.length, 1);
  const routing = anchorRoutingCalls[0];
  assert.ok(routing, "expected anchor routing to be registered");
  assert.equal(typeof routing.onOpenTab, "function");
  assert.equal(typeof routing.onOpenAuth, "function");
  assert.equal(typeof routing.onOpenLegal, "function");
});

await test("the loading gate renders the same from the root path", () => {
  resetRecordings();
  windowStub.location.pathname = "/";
  const html = renderToString(createElement(App));
  assert.ok(html.includes("Loading Emindray"), html);
  assert.deepEqual(authRouteCalls, ["/"]);
});
