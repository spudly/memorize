import { useEffect, useState, type FC } from "react";
import type { SyncController, SyncControllerState } from "@emindray/client";

import { i18n } from "../locales/i18n";

type Props = {
  controller: SyncController;
};

/**
 * The Account section's sync block (#149 T3), rendered through
 * ProfilePage's section slot: last-synced time, the last sync
 * error when there is one, and the manual Sync now trigger.
 * Built from plain DOM elements with no styling: all styling
 * lives in @spudly/ui (the no-page-styling rule), and the DS has
 * no sync section view yet — this block is content and behaviour
 * only, ready to be absorbed by a DS view later.
 */
const SyncSection: FC<Props> = ({ controller }) => {
  const [state, setState] = useState<SyncControllerState>(() => controller.getState());
  useEffect(
    () =>
      controller.subscribe(() => {
        setState(controller.getState());
      }),
    [controller],
  );
  const lastSynced = state.lastSyncedAt
    ? i18n._({
        id: "sync.lastSynced",
        message: "Last synced {date}",
        values: { date: new Date(state.lastSyncedAt).toLocaleString(i18n.locale) },
      })
    : i18n._({ id: "sync.notSynced", message: "Not synced yet" });
  const title = i18n._({ id: "sync.title", message: "Sync" });
  return (
    <section aria-label={title}>
      <h2>{title}</h2>
      <p>{lastSynced}</p>
      {state.error ? <p role="alert">{state.error}</p> : null}
      <button
        type="button"
        disabled={state.isSyncing}
        onClick={() => {
          controller.syncNow().catch(() => {
            // The controller captures failures into its state.
          });
        }}
      >
        {state.isSyncing
          ? i18n._({ id: "sync.syncing", message: "Syncing…" })
          : i18n._({ id: "sync.now", message: "Sync now" })}
      </button>
    </section>
  );
};

export default SyncSection;
