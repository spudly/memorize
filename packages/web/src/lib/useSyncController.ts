import { useEffect, useMemo } from "react";
import type { MemorizeStore, SyncController } from "@emindray/client";

import { createWebSyncController } from "./sync";

/**
 * The web app's sync controller (#149 T3): created once for the
 * store, disposed on unmount, and the tab becoming visible again
 * is a sync trigger (alongside sign-in and debounced mutations,
 * which the controller wires itself). Null when no server URL is
 * configured.
 */
export function useSyncController(store: MemorizeStore): SyncController | null {
  const controller = useMemo(() => createWebSyncController(store), [store]);
  useEffect(() => {
    const onVisibility = (): void => {
      if (document.visibilityState === "visible") {
        controller?.syncNow().catch(() => {
          // Failures are captured in the controller's state.
        });
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      controller?.dispose();
    };
  }, [controller]);
  return controller;
}
