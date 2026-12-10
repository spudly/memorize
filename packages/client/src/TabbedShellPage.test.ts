/**
 * Contract test for TabbedShellPage (memorize #185;
 * copied from spudly/design-system's TabbedShellPage
 * contract test (#438 Part 5) and adapted to this host's
 * test setup, exactly as the previous migrations' were).
 *
 * The page is called directly and the element tree it
 * returns is inspected — the AppTopBar brand, the Tabs
 * mapping (id → value, the page's own icon selection, the
 * selection callback), the LazySlot keyed by the active
 * surface with only the active tab's content inside it, the
 * override (drill) case, the link form's href mapping, the
 * notice row, and the banner views ARE the rendered
 * contract, observable without reading source.
 *
 * Host adaptations: the DS original loads the built page
 * from the DS dist with its internal shell-runtime harness
 * and SSR-renders it. Here the page is imported from
 * source, with "@spudly/ui" redirected to the local
 * spudlyUiStub by the client Jest project's
 * moduleNameMapper (see jest.config.cjs at the repo root)
 * — the published @spudly/ui entry pulls in react-native /
 * react-native-svg, which a plain Node test process cannot
 * parse. "react-native" is likewise mapped to
 * reactNativeStub (the copied ChunkErrorBoundary and
 * StatusMessage read Platform from it; BoundedList imports
 * FlatList from it). The DS test's built-barrel pin is
 * dropped: the page is exported from @emindray/client's
 * TabbedShellPage subpath, not from the package barrel —
 * the barrel stays free of @spudly/ui so plain-Node
 * consumers of the engine never load it. The DS SSR cases
 * (pending/failed surfaces, link-form hrefs in HTML) are
 * not carried over: this host's contract tests inspect
 * element trees only, and the slot's Suspense/boundary
 * composition is pinned on the LazySlot element the page
 * renders (its fallback composition is the DS's, copied in
 * LazySlot.tsx). The shell assertions follow the host
 * copy's shell adaptation (memorize #189/#191/#192/#193
 * pattern): no BigFooterShell wrapper — the page renders
 * directly in ScreenContainer — and no footer prop crosses.
 * Tab content crosses as plain strings here (content is
 * ReactNode data; the tree assertions read it back
 * verbatim), so this suite needs no JSX and runs as a
 * .test.ts like every other client suite. The stub gains
 * exactly the exports this page and its copied views need
 * that it lacked — `AppTopBar`, `Tabs`, `Row`, `Spacer`,
 * `FixedActionBanner`, `TextLink`, `BoxSkeleton`,
 * `SkeletonPanel`, `TextSkeleton`, and `useVoice` — and its
 * `tokens` gains the typography scale StatusMessage reads.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import "./reactNativeStub";

import { ConsentBannerView } from "./ConsentBannerView";
import { InstallBannerView } from "./InstallBannerView";
import { LazySlot } from "./LazySlot";
import { StatusMessage } from "./StatusMessage";
import { AppTopBar, Button, Row, ScreenContainer, Tabs } from "./spudlyUiStub";

type TestElement = {
  type: unknown;
  key?: string | null;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./TabbedShellPage")) as unknown as {
    TabbedShellPage: PageComponent;
  };
  return page.TabbedShellPage;
}

function screenChildren(tree: TestElement): (TestElement | null)[] {
  // The page renders its content directly in ScreenContainer —
  // @spudly/ui 17.2.0 exports no footer shell for it to wrap in
  // (see the shell adaptation note in the page's header).
  assert.equal(tree.type, ScreenContainer);
  const children = tree.props.children as (TestElement | null) | (TestElement | null)[];
  return Array.isArray(children) ? children : [children];
}

function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  assert.ok(item !== undefined, `expected an element at index ${String(index)}`);
  return item;
}

const onTabSelect = (): void => {
  /* noop */
};

function press(element: TestElement, prop: string): void {
  const fn = element.props[prop];
  assert.equal(typeof fn, "function", `expected a function in the ${prop} prop`);
  if (typeof fn === "function") {
    const handler = fn as () => void;
    handler();
  }
}

const TABS = [
  { id: "verses", label: "My verses", content: "VERSES SURFACE" },
  { id: "tags", label: "Tags", content: "TAGS SURFACE" },
];

function baseProps(overrides: PageProps = {}): PageProps {
  return {
    title: "Memorize",
    tabs: TABS,
    activeTabId: "verses",
    onTabSelect,
    ...overrides,
  };
}

test("the shell is the plain ScreenContainer; the header is AppTopBar with the title as its brand", async () => {
  const TabbedShellPage = await loadPage();
  const tree = TabbedShellPage(baseProps());
  assert.equal(tree.type, ScreenContainer, "the shell is the plain ScreenContainer");
  assert.equal(tree.props.footer, undefined, "no footer crosses — the host copy drops the shell props");
  const children = screenChildren(tree);
  assert.equal(at(children, 0), null, "no install banner data — no install banner renders");
  const topBar = at(children, 1);
  assert.ok(topBar !== null);
  assert.equal(topBar.type, AppTopBar, "the header is the shared AppTopBar view (#437)");
  assert.deepEqual(topBar.props.brand, { label: "Memorize" }, "the title is the top bar's brand");
  assert.equal(at(children, 5), null, "no consent banner data — no consent banner renders");
});

test("the slot renders only the active tab's content, keyed by the active surface", async () => {
  const TabbedShellPage = await loadPage();
  const tree = TabbedShellPage(baseProps({ tabsLabel: "Memorize sections", activeTabId: "tags" }));
  const children = screenChildren(tree);
  const tabBar = at(children, 2);
  assert.ok(tabBar !== null);
  assert.equal(tabBar.type, Tabs);
  // The tab bar receives the tabs mapped to the Tabs contract:
  // id → value, and the page's own icon selection (#880) — the
  // known "tags" id carries its glyph as data, the unknown
  // "verses" id carries none.
  assert.deepEqual(tabBar.props.tabs, [
    { value: "verses", label: "My verses" },
    { value: "tags", label: "Tags", icon: "tags" },
  ]);
  assert.equal(tabBar.props.value, "tags");
  assert.equal(tabBar.props.onValueChange, onTabSelect);
  assert.equal(tabBar.props.label, "Memorize sections");
  assert.equal(at(children, 3), null, "no notice data — no notice renders");
  const slot = at(children, 4);
  assert.ok(slot !== null);
  assert.equal(slot.type, LazySlot, "content renders through the internal LazySlot");
  assert.equal(slot.key, "tags", "the slot is keyed by the active surface");
  assert.equal(slot.props.children, "TAGS SURFACE", "only the active tab's content renders");
});

test("an explicit tab type wins the icon lookup over the legacy id fallback", async () => {
  const TabbedShellPage = await loadPage();
  const tree = TabbedShellPage(
    baseProps({
      tabs: [{ id: "custom", label: "Home", type: "home", content: "HOME SURFACE" }],
      activeTabId: "custom",
    }),
  );
  const tabBar = at(screenChildren(tree), 2);
  assert.ok(tabBar !== null);
  assert.deepEqual(tabBar.props.tabs, [{ value: "custom", label: "Home", icon: "home" }]);
});

test("an override surface replaces tab content with no tab selected; contentKey wins", async () => {
  const TabbedShellPage = await loadPage();
  const tree = TabbedShellPage(baseProps({ activeTabId: null, children: "DRILL SURFACE" }));
  const children = screenChildren(tree);
  const tabBar = at(children, 2);
  assert.ok(tabBar !== null);
  assert.equal(tabBar.props.value, "", "no tab is selected while the override shows");
  const slot = at(children, 4);
  assert.ok(slot !== null);
  assert.equal(slot.key, "override");
  assert.equal(slot.props.children, "DRILL SURFACE");
  const keyed = TabbedShellPage(baseProps({ contentKey: "verse-42" }));
  const keyedSlot = at(screenChildren(keyed), 4);
  assert.ok(keyedSlot !== null);
  assert.equal(keyedSlot.key, "verse-42", "the host's contentKey wins");
});

test("the link form maps tabs to hrefs and renders the host's page as children", async () => {
  const TabbedShellPage = await loadPage();
  const tree = TabbedShellPage({
    variant: "link",
    title: "Memorize",
    tabsLabel: "Memorize sections",
    tabs: [
      { id: "verses", label: "My verses", href: "/verses" },
      { id: "search", label: "Search", href: "/search" },
    ],
    activeTabId: "verses",
    children: "CURRENT PAGE SURFACE",
  });
  const children = screenChildren(tree);
  const tabBar = at(children, 2);
  assert.ok(tabBar !== null);
  assert.equal(tabBar.props.variant, "link");
  assert.deepEqual(tabBar.props.tabs, [
    { value: "verses", label: "My verses", href: "/verses" },
    { value: "search", label: "Search", href: "/search" },
  ]);
  assert.equal(tabBar.props.value, "verses");
  assert.equal(tabBar.props.onValueChange, undefined, "navigation itself is the activation — no callback");
  const slot = at(children, 4);
  assert.ok(slot !== null);
  assert.equal(slot.type, LazySlot);
  assert.equal(slot.props.children, "CURRENT PAGE SURFACE");
});

test("notice (#765): absent by default; when present it forwards message + action and the callback fires", async () => {
  const TabbedShellPage = await loadPage();
  const bare = TabbedShellPage(baseProps());
  assert.equal(at(screenChildren(bare), 3), null, "no notice data — no notice renders");
  let presses = 0;
  const onPress = (): void => {
    presses += 1;
  };
  const withNotice = TabbedShellPage(
    baseProps({
      notice: {
        message: "Your verses could not be refreshed.",
        action: { label: "Try again", onPress },
      },
    }),
  );
  const noticeRow = at(screenChildren(withNotice), 3);
  assert.ok(noticeRow !== null);
  assert.equal(noticeRow.type, Row, "the notice renders in the banner Row");
  const noticeChildren = noticeRow.props.children as (TestElement | null)[];
  const status = at(noticeChildren, 0);
  assert.ok(status !== null);
  assert.equal(status.type, StatusMessage, "the message renders through StatusMessage (the polite live region)");
  assert.equal(status.props.message, "Your verses could not be refreshed.");
  const action = at(noticeChildren, 1);
  assert.ok(action !== null);
  assert.equal(action.type, Button);
  assert.equal(action.props.children, "Try again");
  press(action, "onPress");
  assert.equal(presses, 1, "the notice action callback fires");
  const slot = at(screenChildren(withNotice), 4);
  assert.ok(slot !== null);
  assert.equal(slot.props.children, "VERSES SURFACE", "the tab content stays mounted under the notice");
});

test("banners (#879): absent by default; when present the shell renders the banner views with the host data forwarded", async () => {
  const TabbedShellPage = await loadPage();
  let accepts = 0;
  let dismissals = 0;
  const consentBanner = {
    messageBeforeLink: "We use cookies and analytics as described in our",
    linkLabel: "privacy policy",
    linkHref: "/privacy",
    messageAfterLink: ".",
    onAccept: (): void => {
      accepts += 1;
    },
    onDecline: (): void => {
      /* noop */
    },
  };
  const installBanner = {
    message: "Get the Memorize app for daily review reminders.",
    links: [{ label: "Download on the App Store", href: "/get-the-app" }],
    onDismiss: (): void => {
      dismissals += 1;
    },
  };
  const tree = TabbedShellPage(baseProps({ consentBanner, installBanner }));
  const children = screenChildren(tree);
  const install = at(children, 0);
  assert.ok(install !== null);
  assert.equal(install.type, InstallBannerView, "the install banner renders through InstallBannerView");
  assert.deepEqual(
    install.props,
    { ...installBanner, pinning: "flow" },
    "the install banner data crosses unchanged, rendered in flow above the top bar (#903)",
  );
  const consent = at(children, 5);
  assert.ok(consent !== null);
  assert.equal(consent.type, ConsentBannerView, "the consent banner renders through ConsentBannerView");
  assert.deepEqual(consent.props, consentBanner, "the consent banner data crosses unchanged");
  press(consent, "onAccept");
  press(install, "onDismiss");
  assert.equal(accepts, 1, "the accept callback fires");
  assert.equal(dismissals, 1, "the dismiss callback fires");
});

test("onReload forwards to the lazy slot; without content no slot renders", async () => {
  const TabbedShellPage = await loadPage();
  const onReload = (): void => {
    /* noop */
  };
  const tree = TabbedShellPage(baseProps({ onReload }));
  const slot = at(screenChildren(tree), 4);
  assert.ok(slot !== null);
  assert.equal(slot.props.onReload, onReload, "the recovery action forwards to the slot's boundary");
  const empty = TabbedShellPage(baseProps({ activeTabId: "missing" }));
  assert.equal(at(screenChildren(empty), 4), null, "no active tab and no override — no slot renders");
});
