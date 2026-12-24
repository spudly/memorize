import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { AppShellPage } from "./AppShellPage";
import { DrillDemo, NativeTabBarDemo, emindrayFooter, emindrayTabs, nativeTabs } from "./AppShellPage.demos";

/**
 * Stories for AppShellPage (#199, #205) — Emindray's one host shell (web routed nav and native bottom tab bar):
 * the DS routed shell composed with Emindray's brand, its
 * four tabs as nav, the header actions for each auth state,
 * and the BigFooter. The demo surfaces and shell data live
 * in AppShellPage.demos.tsx (split for the line budget).
 * Theme pinned to Quiet Dawn, Emindray's brand.
 *
 * The footer data is the host's real footer shape: an Explore
 * column carrying the four live tab destinations, a Legal
 * column carrying the three legal pages (Privacy Policy
 * /privacy #200, Terms of Service /terms #201, Consent
 * Preferences /privacy/consent #202 — all landed, so every
 * link is live), and an Account column carrying the live auth
 * destinations, with empty store / social sections.
 */
const meta: Meta<typeof AppShellPage> = {
  title: "Pages/Memorize/AppShellPage",
  component: AppShellPage,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof AppShellPage>;

/** Signed out: Sign in / Create account header actions, the Account column in the footer. */
export const SignedOut: Story = {
  render: () => (
    <AppShellPage
      brandLabel="Emindray"
      navLabel="Emindray sections"
      tabs={emindrayTabs}
      activeTabId="verses"
      actions={[
        { id: "sign-in", label: "Sign in", href: "/sign-in" },
        { id: "sign-up", label: "Create account", href: "/sign-up" },
      ]}
      footer={emindrayFooter}
    />
  ),
};

/** Signed in: the account action names the signed-in user; the footer's Account column leads to Settings. */
export const SignedIn: Story = {
  render: () => (
    <AppShellPage
      brandLabel="Emindray"
      navLabel="Emindray sections"
      tabs={emindrayTabs}
      activeTabId="review"
      actions={[
        {
          id: "account",
          label: "stephen@example.com",
          onPress: () => {
            /* noop */
          },
        },
      ]}
      footer={{
        ...emindrayFooter,
        columns: [
          emindrayFooter.columns[0] ?? { title: "Explore", links: [] },
          emindrayFooter.columns[1] ?? { title: "Legal", links: [] },
          { title: "Account", links: [{ label: "Settings", href: "/settings" }] },
        ],
      }}
    />
  ),
};

export const DrillOpen: Story = {
  render: () => <DrillDemo />,
};

export const NativeTabBar: Story = {
  render: () => <NativeTabBarDemo />,
};

/**
 * The native drill (#205): the immersive override — no tab
 * is current, the bottom bar is suppressed, and the drill
 * surface replaces the tab content.
 */
export const NativeDrillImmersive: Story = {
  render: () => (
    <AppShellPage
      brandLabel="Emindray"
      navLabel="Emindray sections"
      tabs={nativeTabs}
      activeTabId={null}
      onTabSelect={() => {
        /* noop — the bar is suppressed while immersive */
      }}
    >
      <SectionCard title="Drill — Alma 37:37">
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for ____.
        </Text>
      </SectionCard>
    </AppShellPage>
  ),
};
