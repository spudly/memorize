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
 * without reading source. A second suite pins the absorbed
 * frame's own contract: the BigFooterShell / ScreenContainer
 * composition, the top bar, the banners, the lazy slot's key,
 * and the immersive tab-bar presentation.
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
import { ConsentBannerView } from "./ConsentBannerView";
import { InstallBannerView } from "./InstallBannerView";
import { LazySlot } from "./LazySlot";
import {
  AppTopBar as StubAppTopBar,
  BigFooterShell as StubBigFooterShell,
  FeedbackBubbleView as StubFeedbackBubbleView,
  ScreenContainer as StubScreenContainer,
  TabBarView as StubTabBarView,
} from "./spudlyUiStub";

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

describe("AppShellPageFrame (#274, absorbed from @spudly/ui)", () => {
  type FrameProps = Parameters<typeof AppShellPageFrame>[0];

  function frameBase(overrides: Partial<FrameProps> = {}): FrameProps {
    return {
      brand: { label: "Emindray", href: "/" },
      navItems: [
        { id: "verses", label: "My verses", href: "/" },
        { id: "search", label: "Search", href: "/search" },
      ],
      navLabel: "Emindray sections",
      activeItemId: "verses",
      children: "VERSES SURFACE",
      ...overrides,
    };
  }

  /** The frame's ScreenContainer children, as element trees (nulls dropped). */
  function shellChildren(tree: TestElement): TestElement[] {
    const container = tree.props.children as TestElement;
    assert.equal(container.type, StubScreenContainer);
    const children = container.props.children as (TestElement | null)[];
    return children.filter((child): child is TestElement => child !== null);
  }

  function findChild(children: TestElement[], type: unknown): TestElement | undefined {
    return children.find((child) => child.type === type);
  }

  it("wraps the shell in BigFooterShell (content scroll mode) with the footer data", () => {
    const tree = AppShellPageFrame(frameBase({ footer: FOOTER as NonNullable<FrameProps["footer"]> }));
    assert.equal(tree.type, StubBigFooterShell);
    assert.equal(tree.props.scrollMode, "content");
    assert.deepEqual(tree.props.footer, FOOTER);
  });

  it("renders the standard top bar with brand, nav items, and the active item", () => {
    const children = shellChildren(AppShellPageFrame(frameBase()));
    const topBar = findChild(children, StubAppTopBar);
    assert.ok(topBar);
    assert.deepEqual(topBar.props.brand, { label: "Emindray", href: "/" });
    assert.deepEqual(topBar.props.navItems, [
      { id: "verses", label: "My verses", href: "/" },
      { id: "search", label: "Search", href: "/search" },
    ]);
    assert.equal(topBar.props.activeItemId, "verses");
    assert.equal(topBar.props.navLabel, "Emindray sections");
  });

  it("renders the page through the lazy slot, keyed by the active item by default", () => {
    const children = shellChildren(AppShellPageFrame(frameBase()));
    const slot = findChild(children, LazySlot);
    assert.ok(slot);
    assert.equal(slot.key, "verses");
    assert.equal(slot.props.children, "VERSES SURFACE");
  });

  it("renders the install banner in flow and the consent banner after the slot", () => {
    const installBanner = {
      message: "Get the app",
      links: [{ label: "App Store", href: "https://example.com/app" }],
      onDismiss: (): void => undefined,
    };
    const consentBanner = {
      messageBeforeLink: "We use cookies.",
      linkLabel: "Privacy Policy",
      linkHref: "/privacy",
      onAccept: (): void => undefined,
      onDecline: (): void => undefined,
    };
    const children = shellChildren(AppShellPageFrame(frameBase({ installBanner, consentBanner })));
    const install = findChild(children, InstallBannerView);
    assert.ok(install);
    assert.equal(install.props.pinning, "flow");
    assert.equal(install.props.message, "Get the app");
    const consent = findChild(children, ConsentBannerView);
    assert.ok(consent);
    assert.equal(consent.props.linkHref, "/privacy");
  });

  it("renders a standard tab bar after the slot and suppresses it when immersive (#1181)", () => {
    const onTabSelect = (): void => undefined;
    const tabBar = {
      tabs: [{ id: "verses", label: "My verses" }],
      activeTabId: "verses",
      onTabSelect,
    };
    const standard = shellChildren(AppShellPageFrame(frameBase({ tabBar })));
    const bar = findChild(standard, StubTabBarView);
    assert.ok(bar);
    assert.equal(bar.props.activeTabId, "verses");

    const immersive = shellChildren(
      AppShellPageFrame(
        frameBase({
          activeItemId: null,
          tabBar: {
            ...tabBar,
            activeTabId: null,
            presentation: "immersive",
            immersiveContent: "DRILL SURFACE",
          },
        }),
      ),
    );
    assert.equal(findChild(immersive, StubTabBarView), undefined);
    const slot = findChild(immersive, LazySlot);
    assert.ok(slot);
    assert.equal(slot.key, "immersive");
    assert.equal(slot.props.children, "DRILL SURFACE");
  });

  it("renders the feedback bubble only when the host supplies it", () => {
    const without = shellChildren(AppShellPageFrame(frameBase()));
    assert.equal(findChild(without, StubFeedbackBubbleView), undefined);
    const bubble = { open: false, onToggle: (): void => undefined };
    const withBubble = shellChildren(AppShellPageFrame(frameBase({ feedbackBubble: bubble })));
    const rendered = findChild(withBubble, StubFeedbackBubbleView);
    assert.ok(rendered);
    assert.equal(rendered.props.open, false);
  });
});
