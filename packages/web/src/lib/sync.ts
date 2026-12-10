import {
  createSyncController,
  createHttpSyncClient,
  type MemorizeStore,
  type SyncController,
} from "@emindray/client";

import { authStore } from "./auth";
import { webStorage } from "./storage";

/**
 * The web sync controller (#149 T3). The sync server's base URL
 * arrives via VITE_SERVER_URL; when it is unset the app has no sync
 * controller at all — signed-in or not, the app behaves exactly as
 * it did before T3.
 */
export function createWebSyncController(store: MemorizeStore): SyncController | null {
  const baseUrl = import.meta.env.VITE_SERVER_URL as string | undefined;
  if (!baseUrl) {
    return null;
  }
  return createSyncController({
    store,
    storage: webStorage,
    getSession: () => authStore.getState().session,
    subscribeAuth: (listener) => authStore.subscribe(listener),
    client: createHttpSyncClient(baseUrl),
  });
}
