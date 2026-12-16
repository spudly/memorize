import type { Meta, StoryObj } from "@storybook/react";

import { InstallBannerView } from "./InstallBannerView";

/**
 * Stories for InstallBannerView (#211 tranche 19) — the mobile-app
 * install banner as a view: the top-pinned FixedActionBanner with
 * its message, inline app-store links (hrefs, #248), and a dismiss
 * action whose label defaults to the voice object's
 * installBannerView dismissLabel (#539). The fixture is Memorize's
 * mobile-app prompt as the host passes it, the same fixture
 * TabbedShellPage's stories use (#879). Theme pinned to Quiet
 * Dawn, Memorize's brand.
 */
const meta: Meta<typeof InstallBannerView> = {
  title: "Views/InstallBannerView",
  component: InstallBannerView,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof InstallBannerView>;

const appStoreLinks = [
  { label: "Download on the App Store", href: "/get-the-app" },
  { label: "Get it on Google Play", href: "/get-the-app" },
];

/** The banner as the hosts render it: viewport-pinned at the top, voice default dismiss label. */
export const Default: Story = {
  render: () => (
    <InstallBannerView
      message="Get the Memorize app for daily review reminders."
      links={appStoreLinks}
      onDismiss={() => {
        /* noop */
      }}
    />
  ),
};

/**
 * Page-chrome placement (#903): `pinning="flow"` sits the banner in
 * the document flow above the page header instead of overlaying
 * it, and the dismiss label is host-supplied.
 */
export const InFlow: Story = {
  render: () => (
    <InstallBannerView
      message="Get the Memorize app for daily review reminders."
      links={appStoreLinks}
      pinning="flow"
      dismissAriaLabel="Dismiss the install banner"
      onDismiss={() => {
        /* noop */
      }}
    />
  ),
};
