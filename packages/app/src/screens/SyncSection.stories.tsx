import type { Meta, StoryObj } from "@storybook/react";
import type { SyncController, SyncControllerState } from "@emindray/client";

import SyncSection from "./SyncSection";

/**
 * Stories for SyncSection (#211 tranche 22) — the Account
 * section's sync block (#149 T3): last-synced time, the last
 * sync error when there is one, and the manual Sync now
 * trigger (disabled with the syncing label while a sync
 * runs). The controller is a fixture double in the shape of
 * the section's own Jest tests, so each state is
 * deterministic. The section translates through the app i18n
 * singleton directly, so no provider wrapper is needed.
 */
const meta: Meta<typeof SyncSection> = {
  title: "Host/SyncSection",
  component: SyncSection,
};

export default meta;
type Story = StoryObj<typeof SyncSection>;

function controllerDouble(state: SyncControllerState): SyncController {
  return {
    getState: () => state,
    subscribe: () => () => {
      // No listeners in the double.
    },
    syncNow: () => Promise.resolve(true),
    dispose: () => {
      // Nothing to dispose in the double.
    },
  } as unknown as SyncController;
}

/** Before any sync: the title and the not-synced line, the trigger idle. */
export const NotSyncedYet: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({ lastSyncedAt: null, isSyncing: false, error: null })}
    />
  ),
};

/** After a sync: the locale-formatted last-synced line. */
export const LastSynced: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({
        lastSyncedAt: "2026-12-01T12:00:00.000Z",
        isSyncing: false,
        error: null,
      })}
    />
  ),
};

/** A failed sync: the controller's captured error renders above the trigger. */
export const WithError: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({
        lastSyncedAt: "2026-12-01T12:00:00.000Z",
        isSyncing: false,
        error: "Sync failed: offline",
      })}
    />
  ),
};

/** While a sync runs: the trigger is disabled with the syncing label. */
export const Syncing: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({ lastSyncedAt: null, isSyncing: true, error: null })}
    />
  ),
};
