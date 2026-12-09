import { useSyncExternalStore, type FC } from "react";
import { Pressable, Text, View } from "react-native";
import type { SyncController } from "@emindray/client";

import { i18n } from "../locales/i18n";

type Props = {
  controller: SyncController;
};

/**
 * The Account section's sync block (#149 T3), rendered through
 * ProfilePage's section slot: last-synced time, the last sync
 * error when there is one, and the manual Sync now trigger.
 * Built from plain React Native primitives with no styling: all
 * styling lives in @spudly/ui (the no-page-styling rule), and the
 * DS has no sync section view yet — this block is content and
 * behaviour only, ready to be absorbed by a DS view later.
 */
const SyncSection: FC<Props> = ({ controller }) => {
  const state = useSyncExternalStore(
    (onStoreChange) => controller.subscribe(onStoreChange),
    () => controller.getState(),
    () => controller.getState(),
  );
  const lastSynced = state.lastSyncedAt
    ? i18n._({
        id: "sync.lastSynced",
        message: "Last synced {date}",
        values: { date: new Date(state.lastSyncedAt).toLocaleString(i18n.locale) },
      })
    : i18n._({ id: "sync.notSynced", message: "Not synced yet" });
  return (
    <View>
      <Text>{i18n._({ id: "sync.title", message: "Sync" })}</Text>
      <Text>{lastSynced}</Text>
      {state.error ? <Text>{state.error}</Text> : null}
      <Pressable
        accessibilityLabel={i18n._({ id: "sync.now", message: "Sync now" })}
        accessibilityRole="button"
        disabled={state.isSyncing}
        onPress={() => {
          controller.syncNow().catch(() => {
            // The controller captures failures into its state.
          });
        }}
      >
        <Text>
          {state.isSyncing
            ? i18n._({ id: "sync.syncing", message: "Syncing…" })
            : i18n._({ id: "sync.now", message: "Sync now" })}
        </Text>
      </Pressable>
    </View>
  );
};

export default SyncSection;
