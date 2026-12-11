import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Card, SectionCard, Text } from "@spudly/ui";

import { AppShellPage, type AppShellPageTab, type EmindrayAppShellFooter } from "./AppShellPage";

/**
 * Stories for AppShellPage (#199) — Emindray's web host shell:
 * the DS routed shell composed with Emindray's brand, its
 * four tabs as nav, the header actions for each auth state,
 * and the BigFooter. The tab set, labels, and list label are
 * Emindray's real shell values (packages/web/src/App.tsx);
 * the tab surfaces are static stand-ins composed from DS
 * components, the way the app's tab hosts slot DS pages into
 * the frame. Theme pinned to Quiet Dawn, Emindray's brand.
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

function VersesContent() {
  return (
    <>
      <SectionCard title="Continue">
        <Text variant="subheading">Alma 37:37</Text>
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for good.
        </Text>
      </SectionCard>
      <Card>
        <Text variant="subheading">Mosiah 2:17</Text>
        <Text variant="hint">In the service of your fellow beings</Text>
      </Card>
    </>
  );
}

function SearchContent() {
  return (
    <SectionCard title="Search">
      <Text>Search the standard works by reference or text.</Text>
    </SectionCard>
  );
}

function ReviewContent() {
  return (
    <SectionCard title="Review">
      <Text>Verses due for review appear here.</Text>
    </SectionCard>
  );
}

function SettingsContent() {
  return (
    <SectionCard title="Settings">
      <Text>Memorization preferences and account settings.</Text>
    </SectionCard>
  );
}

const emindrayTabs: AppShellPageTab[] = [
  { id: "verses", label: "My verses", href: "/", content: <VersesContent /> },
  { id: "search", label: "Search", href: "/search", content: <SearchContent /> },
  { id: "review", label: "Review", href: "/review", content: <ReviewContent /> },
  { id: "settings", label: "Settings", href: "/settings", content: <SettingsContent /> },
];

const emindrayFooter: EmindrayAppShellFooter = {
  brand: { label: "Emindray", href: "/" },
  columns: [
    {
      title: "Explore",
      links: [
        { label: "My verses", href: "/" },
        { label: "Search", href: "/search" },
        { label: "Review", href: "/review" },
        { label: "Settings", href: "/settings" },
      ],
    },
    {
      title: "Legal",
      links: [
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
        { label: "Consent Preferences", href: "/privacy/consent" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "Sign in", href: "/sign-in" },
        { label: "Create account", href: "/sign-up" },
      ],
    },
  ],
  storeLinks: [],
  socialLinks: [],
};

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

/**
 * The drill case (Emindray's /drill/:id): an override surface
 * replaces the tab content and NO nav item is current — the
 * header and footer stay in place around it.
 */
function DrillDemo() {
  const [activeTabId] = useState<string | null>(null);
  return (
    <AppShellPage
      brandLabel="Emindray"
      navLabel="Emindray sections"
      tabs={emindrayTabs}
      activeTabId={activeTabId}
      footer={emindrayFooter}
    >
      <SectionCard title="Drill — Alma 37:37">
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for ____.
        </Text>
      </SectionCard>
    </AppShellPage>
  );
}

export const DrillOpen: Story = {
  render: () => <DrillDemo />,
};
