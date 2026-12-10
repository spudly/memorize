import { useEffect, useMemo } from "react";
import { AppState } from "react-native";
import type { MemorizeStore, SyncController } from "@emindray/client";

import { createAppSyncController } from "./syncClient";

/**
 * The app's sync controller (#149 T3): created once for the store,
 * disposed on unmount, and returning to the foreground is a sync
 * trigger (alongside sign-in and debounced mutations, which the
 * controller wires itself). Null when no server URL is configured.
 */
export function useSyncController(store: MemorizeStore): SyncController | null {
  const controller = useMemo(() => createAppSyncController(store), [store]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        controller?.syncNow().catch(() => {
          // Failures are captured in the controller's state.
        });
      }
    });
    return () => {
      subscription.remove();
      controller?.dispose();
    };
  }, [controller]);
  return controller;
}
