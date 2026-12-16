import type { Meta, StoryObj } from "@storybook/react";

import { ConsentBannerView } from "./ConsentBannerView";

/**
 * Stories for ConsentBannerView (#211 tranche 19) — the cookie /
 * analytics consent banner as a view: the FixedActionBanner with
 * its message composed from text around an inline privacy-policy
 * link and Decline / Accept actions. The copy is the shell's real
 * consent copy, the same fixture TabbedShellPage's stories pass
 * the shell (#879). The accept / decline labels default to the
 * voice object's consentBannerView labels (#539); the second
 * story passes host labels explicitly. Theme pinned to Quiet
 * Dawn, Memorize's brand.
 */
const meta: Meta<typeof ConsentBannerView> = {
  title: "Views/ConsentBannerView",
  component: ConsentBannerView,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof ConsentBannerView>;

/** The banner as the hosts render it, with the voice default action labels. */
export const Default: Story = {
  render: () => (
    <ConsentBannerView
      messageBeforeLink="We use cookies and analytics as described in our"
      linkLabel="privacy policy"
      linkHref="/privacy"
      messageAfterLink="."
      onAccept={() => {
        /* noop */
      }}
      onDecline={() => {
        /* noop */
      }}
    />
  ),
};

/** Host-supplied action labels, and the link ending the sentence (no trailing message). */
export const CustomLabels: Story = {
  render: () => (
    <ConsentBannerView
      messageBeforeLink="Analytics are optional. Read the"
      linkLabel="privacy policy"
      linkHref="/privacy"
      acceptLabel="Allow analytics"
      declineLabel="No thanks"
      onAccept={() => {
        /* noop */
      }}
      onDecline={() => {
        /* noop */
      }}
    />
  ),
};
