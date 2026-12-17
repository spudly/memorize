import type { Meta, StoryObj } from "@storybook/react";
import type { SyncController, SyncControllerState } from "@emindray/client";

import SyncSection from "./SyncSection";

/**
 * Stories for SyncSection (#211 tranche 25) — the account
 * section's sync block (#149 T3): last-synced time, the
 * last sync error when there is one, and the manual Sync
 * now trigger, built from plain DOM elements. The
 * controller is a fixture double in the shape of the
 * section's own tests — a fixed state, a subscribe that
 * never notifies, and a syncNow that resolves — so each
 * story pins one controller state: never synced, synced,
 * and syncing with an error.
 */
const meta: Meta<typeof SyncSection> = {
  title: "Host/SyncSection",
  component: SyncSection,
};

export default meta;
type Story = StoryObj<typeof SyncSection>;

const noop = () => {
  /* noop */
};

function controllerDouble(state: SyncControllerState): SyncController {
  return {
    getState: () => state,
    subscribe: () => noop,
    syncNow: () => Promise.resolve(true),
    dispose: noop,
  };
}

/** Before any sync: the not-synced line, no alert, and an enabled Sync now button. */
export const NotSyncedYet: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({ lastSyncedAt: null, isSyncing: false, error: null })}
    />
  ),
};

/** After a sync: the locale last-synced line, no alert, and an enabled Sync now button. */
export const Synced: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({
        lastSyncedAt: "2026-12-01T15:30:00.000Z",
        isSyncing: false,
        error: null,
      })}
    />
  ),
};

/** While a sync runs: the error as an alert and a disabled Syncing button. */
export const SyncingWithError: Story = {
  render: () => (
    <SyncSection
      controller={controllerDouble({
        lastSyncedAt: "2026-12-01T15:30:00.000Z",
        isSyncing: true,
        error: "Network unreachable",
      })}
    />
  ),
};
