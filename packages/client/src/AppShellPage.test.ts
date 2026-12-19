/**
 * Contract test for AppShellPage (memorize #199), following
 * the TabbedShellPage contract test's pattern (#185): the
 * page is called directly and the element tree it returns is
 * inspected — the AppShellPageFrame element it composes (the
 * shell frame absorbed into this package under #274, formerly
 * @spudly/ui's AppShellPage), the brand, the tab → nav-item
 * mapping (id / label / href / kind), the active item, the
 * header actions, the BigFooter data, and which surface
 * crosses as the shell's children (the active tab's content,
 * or the override) ARE the rendered contract, observable
 * without reading source. The absorbed frame's own contract
 * is pinned by its colocated suite (AppShellPageFrame.test.ts):
 * the BigFooterShell / ScreenContainer composition, the top
 * bar, the banners, the lazy slot's key, and the immersive
 * tab-bar presentation.
 *
 * The page is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the published @spudly/ui entry pulls in
 * react-native / react-native-svg, which a plain Node test
 * process cannot parse. The stub gains exactly the exports
 * the absorbed frame needs that it lacked — `BigFooterShell`,
 * `ContextualTopBar`, `TabBarView`, and `FeedbackBubbleView`,
 * the DS pieces the frame composes.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { AppShellPageFrame } from "./AppShellPage";

type TestElement = {
  type: unknown;
  key?: string | null;
  props: Record<string, unknown>;
};

type PageProps = Record<string, unknown>;

type PageComponent = (props: PageProps) => TestElement;

async function loadPage(): Promise<PageComponent> {
  const page = (await import("./AppShellPage")) as unknown as {
    AppShellPage: PageComponent;
  };
  return page.AppShellPage;
}

const TABS = [
  { id: "verses", label: "My verses", href: "/", content: "VERSES SURFACE" },
  { id: "search", label: "Search", href: "/search", content: "SEARCH SURFACE" },
  { id: "review", label: "Review", href: "/review", content: "REVIEW SURFACE" },
  { id: "settings", label: "Settings", href: "/settings", content: "SETTINGS SURFACE" },
];

const FOOTER = {
  brand: { label: "Emindray", href: "/" },
  columns: [
    {
      title: "Explore",
      links: [
        { label: "My verses", href: "/" },
        { label: "Search", href: "/search" },
      ],
    },
  ],
  storeLinks: [],
  socialLinks: [],
};

function baseProps(overrides: PageProps = {}): PageProps {
  return {
    brandLabel: "Emindray",
    navLabel: "Emindray sections",
    tabs: TABS,
    activeTabId: "verses",
    footer: FOOTER,
    ...overrides,
  };
}

describe("AppShellPage (#199)", () => {
  it("composes the absorbed frame with the brand linking to the first tab's href", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(baseProps());
    assert.equal(tree.type, AppShellPageFrame);
    assert.deepEqual(tree.props.brand, { label: "Emindray", href: "/" });
    assert.equal(tree.props.navLabel, "Emindray sections");
  });

  it("maps the four tabs to nav items as data (id, label, href; no kind without a type)", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(baseProps());
    assert.deepEqual(tree.props.navItems, [
      { id: "verses", label: "My verses", href: "/" },
      { id: "search", label: "Search", href: "/search" },
      { id: "review", label: "Review", href: "/review" },
      { id: "settings", label: "Settings", href: "/settings" },
    ]);
  });

  it("forwards a tab's type as the nav item's kind", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(
      baseProps({
        tabs: [{ id: "home", label: "Home", href: "/", type: "home", content: "HOME SURFACE" }],
        activeTabId: "home",
      }),
    );
    assert.deepEqual(tree.props.navItems, [{ id: "home", label: "Home", href: "/", kind: "home" }]);
  });

  it("renders the active tab's content and names it current", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(baseProps({ activeTabId: "search" }));
    assert.equal(tree.props.activeItemId, "search");
    assert.equal(tree.props.children, "SEARCH SURFACE");
  });

  it("renders the override surface with no nav item current (the drill / auth case)", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(baseProps({ activeTabId: null, children: "DRILL SURFACE" }));
    assert.equal(tree.props.activeItemId, null);
    assert.equal(tree.props.children, "DRILL SURFACE");
  });

  it("passes the header actions and footer data through as data (no header search)", async () => {
    const AppShellPage = await loadPage();
    const actions = [{ id: "sign-in", label: "Sign in", href: "/sign-in" }];
    const tree = AppShellPage(baseProps({ actions }));
    assert.deepEqual(tree.props.actions, actions);
    assert.deepEqual(tree.props.footer, FOOTER);
    assert.equal(tree.props.search, undefined);
  });

  it("passes the native tabs as tabBar data with their types, and no nav items (#205)", async () => {
    const AppShellPage = await loadPage();
    const onTabSelect = (): void => undefined;
    const nativeTabs = [
      { id: "verses", label: "Verses", type: "verses", content: "VERSES SURFACE" },
      { id: "search", label: "Search", type: "find", content: "SEARCH SURFACE" },
      { id: "review", label: "Review", type: "review", content: "REVIEW SURFACE" },
      { id: "settings", label: "Settings", type: "settings", content: "SETTINGS SURFACE" },
    ];
    const tree = AppShellPage(
      baseProps({ tabs: nativeTabs, activeTabId: "search", onTabSelect, footer: undefined }),
    );
    assert.equal("navItems" in tree.props, false);
    assert.deepEqual(tree.props.tabBar, {
      tabs: [
        { id: "verses", label: "Verses", type: "verses" },
        { id: "search", label: "Search", type: "find" },
        { id: "review", label: "Review", type: "review" },
        { id: "settings", label: "Settings", type: "settings" },
      ],
      activeTabId: "search",
      onTabSelect,
      label: "Emindray sections",
    });
    assert.equal(tree.props.children, "SEARCH SURFACE");
  });

  it("renders the native override as the immersive presentation with no tab current (#205)", async () => {
    const AppShellPage = await loadPage();
    const onTabSelect = (): void => undefined;
    const nativeTabs = [
      { id: "verses", label: "Verses", type: "verses", content: "VERSES SURFACE" },
      { id: "search", label: "Search", type: "find", content: "SEARCH SURFACE" },
    ];
    const tree = AppShellPage(
      baseProps({
        tabs: nativeTabs,
        activeTabId: null,
        onTabSelect,
        footer: undefined,
        children: "DRILL SURFACE",
      }),
    );
    const tabBar = tree.props.tabBar as Record<string, unknown>;
    assert.equal(tabBar.presentation, "immersive");
    assert.equal(tabBar.immersiveContent, "DRILL SURFACE");
    assert.equal(tabBar.activeTabId, null);
    assert.equal(tree.props.activeItemId, null);
  });

  it("omits the actions and footer props entirely when the host supplies none", async () => {
    const AppShellPage = await loadPage();
    const tree = AppShellPage(baseProps({ actions: undefined, footer: undefined }));
    assert.equal("actions" in tree.props, false);
    assert.equal("footer" in tree.props, false);
  });
});
