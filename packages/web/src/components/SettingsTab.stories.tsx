import type { Meta, StoryObj } from "@storybook/react";
import { createEmptyAppData, type MemorizeStore } from "@emindray/client";

import SettingsTab from "./SettingsTab";

/**
 * Stories for SettingsTab (#211 tranche 25) — the settings
 * tab host (#101; account #149 T2, sync T3, export T4): the
 * client's MemorizeSettingsPage always renders, the export
 * section renders only when a store exists, and the account
 * section follows the auth state. Its deterministic state
 * in Storybook's unconfigured build is signed out and
 * settled — the auth context defaults to the app auth
 * store, signed out with no session restore in flight — so
 * the account section is the sign-in view, the same state
 * the tab's own tests pin. The signed-in profile and sync
 * states need a real session, so they are not stories. The
 * store is a fixture double in the shape of the tab's own
 * tests, holding the client's real empty app data with one
 * verse entry.
 */
const meta: Meta<typeof SettingsTab> = {
  title: "Host/SettingsTab",
  component: SettingsTab,
};

export default meta;
type Story = StoryObj<typeof SettingsTab>;

function storeDouble(): MemorizeStore {
  const data = createEmptyAppData();
  data.verses = [
    {
      verse: {
        id: "practice-passage-1",
        reference: "Practice Passage 1",
        text: "The old lighthouse keeper climbed the spiral stairs each evening.",
      },
      status: "learning",
      addedAt: "2026-11-01T00:00:00.000Z",
      drillRound: 2,
      drillPeeks: 0,
      reviewsCompleted: 1,
    },
  ];
  return {
    getState: () => ({ data }),
  } as unknown as MemorizeStore;
}

/** Signed out, no store: the settings page and the sign-in account section, no export. */
export const SignedOut: Story = {
  render: () => <SettingsTab />,
};

/** Signed out, with a store: the export section joins the settings page and sign-in form. */
export const SignedOutWithStore: Story = {
  render: () => <SettingsTab store={storeDouble()} />,
};
