import {
  createSyncController,
  createHttpSyncClient,
  type MemorizeStore,
  type SyncController,
} from "@emindray/client";

import { appStorage } from "../lib";

import { authStore } from "./client";

/**
 * The native sync controller (#149 T3). The sync server's base URL
 * arrives via EXPO_PUBLIC_SERVER_URL (Expo inlines EXPO_PUBLIC_*
 * values at build time; read through globalThis like the auth
 * client). When it is unset the app has no sync controller at all —
 * signed-in or not, the app behaves exactly as it did before T3.
 */
const env =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

export function createAppSyncController(store: MemorizeStore): SyncController | null {
  const baseUrl = env.EXPO_PUBLIC_SERVER_URL;
  if (!baseUrl) {
    return null;
  }
  return createSyncController({
    store,
    storage: appStorage,
    getSession: () => authStore.getState().session,
    subscribeAuth: (listener) => authStore.subscribe(listener),
    client: createHttpSyncClient(baseUrl),
  });
}
