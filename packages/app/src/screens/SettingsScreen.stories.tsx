import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import type { MemorizeStore } from "@emindray/client";

import { AuthProvider } from "../auth/AuthProvider";
import { i18n } from "../locales/i18n";

import SettingsScreen from "./SettingsScreen";

/**
 * Stories for SettingsScreen (#211 tranche 21) — the
 * settings tab host (#101; account #149 T2, sync T3, export
 * T4): the MemorizeSettingsPage, the export section when a
 * store is given, and the account section — the sign-in form
 * signed out, the profile (plus the sync block, with a
 * controller) signed in, and nothing while the session
 * restore settles. The screen reads the auth store through
 * AuthProvider; in an unconfigured build (no Supabase env,
 * as in Storybook) the store runs permanently signed out, so
 * the settled account state is deterministic and the signed-
 * in profile branch is AuthProvider-dependent state the DS
 * ProfilePage's own stories cover. The store is a fixture
 * double in the shape of the ExportSection stories. The
 * screen's children translate through Lingui, so each story
 * renders inside the same providers App supplies.
 */
const meta: Meta<typeof SettingsScreen> = {
  title: "Host/SettingsScreen",
  component: SettingsScreen,
};

export default meta;
type Story = StoryObj<typeof SettingsScreen>;

function storeDouble(): MemorizeStore {
  return {
    getState: () => ({
      data: {
        verses: [
          {
            verse: {
              id: "practice-passage-1",
              reference: "Practice Passage 1",
              text: "The old lighthouse keeper climbed the spiral stairs each evening.",
            },
            status: "learning",
            addedAt: "2026-11-01T00:00:00.000Z",
            drillRound: 0,
            drillPeeks: 0,
            reviewsCompleted: 0,
          },
        ],
        settings: {},
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    }),
  } as unknown as MemorizeStore;
}

function Screen({ withStore }: { withStore?: boolean }) {
  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <SettingsScreen store={withStore ? storeDouble() : null} />
      </AuthProvider>
    </I18nProvider>
  );
}

/** Signed out, with a store: settings page, export section, and the sign-in form. */
export const SignedOutWithStore: Story = {
  render: () => <Screen withStore />,
};

/** Signed out, with no store: no export section — settings page and sign-in form only. */
export const SignedOutNoStore: Story = {
  render: () => <Screen />,
};
