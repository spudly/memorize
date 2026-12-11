import { useState } from "react";
import { Card, SectionCard, Text } from "@spudly/ui";

import { AppShellPage, type AppShellPageTab, type AppShellPageTabBarTab, type EmindrayAppShellFooter } from "./AppShellPage";

/**
 * Demo surfaces for the AppShellPage stories (#199, #205),
 * split out of AppShellPage.stories.tsx for the file line
 * budget: static stand-ins composed from DS components, the
 * way the app's tab hosts slot DS pages into the frame, plus
 * Emindray's real shell data (tab set, labels, footer shape).
 */

export function VersesContent() {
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

export function SearchContent() {
  return (
    <SectionCard title="Search">
      <Text>Search the standard works by reference or text.</Text>
    </SectionCard>
  );
}

export function ReviewContent() {
  return (
    <SectionCard title="Review">
      <Text>Verses due for review appear here.</Text>
    </SectionCard>
  );
}

export function SettingsContent() {
  return (
    <SectionCard title="Settings">
      <Text>Memorization preferences and account settings.</Text>
    </SectionCard>
  );
}

export const emindrayTabs: AppShellPageTab[] = [
  { id: "verses", type: "verses", label: "My verses", href: "/", content: <VersesContent /> },
  { id: "search", type: "find", label: "Search", href: "/search", content: <SearchContent /> },
  { id: "review", type: "review", label: "Review", href: "/review", content: <ReviewContent /> },
  { id: "settings", type: "settings", label: "Settings", href: "/settings", content: <SettingsContent /> },
];

export const emindrayFooter: EmindrayAppShellFooter = {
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

/**
 * The drill case (Emindray's /drill/:id): an override surface
 * replaces the tab content and NO nav item is current — the
 * header and footer stay in place around it.
 */
export function DrillDemo() {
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

export const nativeTabs: AppShellPageTabBarTab[] = [
  { id: "verses", type: "verses", label: "Verses", content: <VersesContent /> },
  { id: "search", type: "find", label: "Search", content: <SearchContent /> },
  { id: "review", type: "review", label: "Review", content: <ReviewContent /> },
  { id: "settings", type: "settings", label: "Settings", content: <SettingsContent /> },
];

/**
 * The native shell (#205): the same four sections as bottom
 * tab-bar data — the DS shell renders its own bottom bar
 * with the DS icons for each section's type; the host
 * renders no tab bar of its own.
 */
export function NativeTabBarDemo() {
  const [activeTabId, setActiveTabId] = useState<string | null>("verses");
  return (
    <AppShellPage
      brandLabel="Emindray"
      navLabel="Emindray sections"
      tabs={nativeTabs}
      activeTabId={activeTabId}
      onTabSelect={setActiveTabId}
    />
  );
}
