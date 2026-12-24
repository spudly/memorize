import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { emindrayFooter } from "./AppShellPage.demos";
import { AppShellPageFrame } from "./AppShellPageFrame";

/**
 * Stories for AppShellPageFrame (#274) — the shell frame
 * absorbed into this package from @spudly/ui, rendered
 * directly with Emindray-shaped data: the standard top bar
 * (brand, routed nav, actions) over a page surface with the
 * BigFooter, and the native form (the frame's own bottom
 * tab bar). The host composition that builds this data from
 * Emindray's tabs is AppShellPage (its own stories sit beside
 * this file). Theme pinned to Quiet Dawn, Emindray's brand.
 */
const meta: Meta<typeof AppShellPageFrame> = {
  title: "Pages/Memorize/AppShellPageFrame",
  component: AppShellPageFrame,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof AppShellPageFrame>;

/** Standard header: brand, the four sections as routed nav, signed-out actions, and the BigFooter. */
export const Standard: Story = {
  render: () => (
    <AppShellPageFrame
      brand={{ label: "Emindray", href: "/" }}
      navItems={[
        { id: "verses", label: "My verses", href: "/" },
        { id: "search", label: "Search", href: "/search" },
        { id: "review", label: "Review", href: "/review" },
        { id: "settings", label: "Settings", href: "/settings" },
      ]}
      navLabel="Emindray sections"
      activeItemId="verses"
      actions={[
        { id: "sign-in", label: "Sign in", href: "/sign-in" },
        { id: "sign-up", label: "Create account", href: "/sign-up" },
      ]}
      footer={emindrayFooter}
    >
      <SectionCard title="Continue">
        <Text variant="subheading">Alma 37:37</Text>
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for good.
        </Text>
      </SectionCard>
    </AppShellPageFrame>
  ),
};

/** Native form: the frame renders its own bottom tab bar from the tab data. */
export const NativeTabBar: Story = {
  render: () => (
    <AppShellPageFrame
      brand={{ label: "Emindray", href: "/" }}
      activeItemId="verses"
      tabBar={{
        tabs: [
          { id: "verses", label: "My verses", type: "verses" },
          { id: "search", label: "Search", type: "find" },
          { id: "review", label: "Review", type: "review" },
          { id: "settings", label: "Settings", type: "settings" },
        ],
        activeTabId: "verses",
        onTabSelect: () => {
          /* noop — selection state is host-owned in the real shell */
        },
        label: "Emindray sections",
      }}
    >
      <SectionCard title="Continue">
        <Text variant="subheading">Alma 37:37</Text>
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for good.
        </Text>
      </SectionCard>
    </AppShellPageFrame>
  ),
};
