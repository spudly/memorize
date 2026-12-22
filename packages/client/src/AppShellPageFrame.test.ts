/**
 * Contract test for AppShellPageFrame (#274), the shell frame
 * absorbed into this package from @spudly/ui, following the
 * TabbedShellPage contract test's pattern (#185): the frame
 * is called directly and the element tree it returns is
 * inspected — the BigFooterShell / ScreenContainer
 * composition, the top bar, the banners, the lazy slot's
 * key, and the immersive tab-bar presentation ARE the
 * rendered contract, observable without reading source. The
 * host page that composes this frame is pinned by its own
 * colocated suite (AppShellPage.test.ts).
 *
 * The frame is imported from source, with "@spudly/ui"
 * redirected to the local spudlyUiStub by the client Jest
 * project's moduleNameMapper (see jest.config.cjs at the repo
 * root) — the published @spudly/ui entry pulls in
 * react-native / react-native-svg, which a plain Node test
 * process cannot parse.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the element tree is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import { AppShellPageFrame } from "./AppShellPageFrame";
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
    const tree = AppShellPageFrame(frameBase({ footer: FOOTER })) as unknown as TestElement;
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
