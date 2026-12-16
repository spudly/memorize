/**
 * SyncSection tests for the web host (#149 T3), in the web
 * package's node:test style with the module-mock pattern:
 * `react` is doubled by a slot-based `useState` plus a capturing
 * `useEffect` (so the section can be called directly, its effect
 * run by hand, and the section re-called as the re-render), and
 * the locales module's i18n singleton is doubled by an
 * interpolating pass-through (the real singleton activates
 * catalogs at load). The controller is a recording fake whose
 * state the test controls and whose listeners the test notifies,
 * exactly as the real controller's subscribe contract allows.
 *
 * The contract pinned here: the section is labelled by the sync
 * title; with no sync yet the line reads "Not synced yet", and
 * after a sync it reads "Last synced <locale datetime>"; the
 * last error renders as an alert only when there is one; the
 * button reads "Sync now" and is enabled while idle, reads
 * "Syncing…" and is disabled while a sync runs, and clicking it
 * calls the controller's syncNow with a rejection swallowed
 * (the controller captures failures into its state); running
 * the effect subscribes to the controller, a notification after
 * a state change re-renders the new state, and the effect's
 * cleanup unsubscribes.
 */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

import * as realReact from "react";
import type { SyncController, SyncControllerState } from "@emindray/client";

// --- Slot-based useState + capturing useEffect doubles -------------------

const slots: unknown[] = [];
let cursor = 0;
let pendingEffect: (() => void | (() => void)) | null = null;

function stateDouble<T>(initial: T | (() => T)): [T, (next: T) => void] {
  const index = cursor;
  cursor += 1;
  if (!(index in slots)) {
    slots[index] = typeof initial === "function" ? (initial as () => T)() : initial;
  }
  const setState = (next: T): void => {
    slots[index] = next;
  };
  return [slots[index] as T, setState];
}

function effectDouble(effect: () => void | (() => void)): void {
  pendingEffect = effect;
}

mock.module("react", {
  exports: { ...realReact, useState: stateDouble, useEffect: effectDouble },
});

// --- Recording doubles ---------------------------------------------------

const passThroughI18n = {
  locale: "en-US",
  _: (descriptor: { message: string; values?: { date: string } }): string =>
    descriptor.values
      ? descriptor.message.replace("{date}", descriptor.values.date)
      : descriptor.message,
};

mock.module("../locales/i18n.ts", {
  exports: { i18n: passThroughI18n },
});

const { default: SyncSection } = await import("./SyncSection");

let controllerState: SyncControllerState = { lastSyncedAt: null, isSyncing: false, error: null };
const listeners = new Set<() => void>();
const syncNowCalls: string[] = [];
let syncNowBehavior: () => Promise<boolean> = () => Promise.resolve(true);

const fakeController = {
  getState: (): SyncControllerState => controllerState,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  syncNow: (): Promise<boolean> => {
    syncNowCalls.push("syncNow");
    return syncNowBehavior();
  },
  dispose: (): void => {},
} as unknown as SyncController;

type TestElement = {
  type: unknown;
  props: { children?: unknown; [key: string]: unknown };
};

const renderSection = (): {
  section: TestElement;
  heading: TestElement;
  line: TestElement;
  alert: TestElement | null;
  button: TestElement;
} => {
  cursor = 0;
  const section = SyncSection({ controller: fakeController }) as unknown as TestElement;
  assert.equal(section.type, "section", "the block renders a section element");
  assert.equal(section.props["aria-label"], "Sync", "the section is labelled by the sync title");
  const children = section.props.children as TestElement[];
  assert.equal(children.length, 4);
  const [heading, line, alert, button] = children as [
    TestElement,
    TestElement,
    TestElement | null,
    TestElement,
  ];
  return { section, heading, line, alert, button };
};

const resetState = (next: SyncControllerState): void => {
  slots.length = 0;
  listeners.clear();
  syncNowCalls.length = 0;
  syncNowBehavior = () => Promise.resolve(true);
  pendingEffect = null;
  controllerState = next;
};

const flush = async (): Promise<void> => {
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
};

await test("before any sync the section shows the title, the not-synced line, no alert, and an enabled Sync now button", () => {
  resetState({ lastSyncedAt: null, isSyncing: false, error: null });
  const { heading, line, alert, button } = renderSection();
  assert.equal(heading.type, "h2");
  assert.equal(heading.props.children, "Sync");
  assert.equal(line.type, "p");
  assert.equal(line.props.children, "Not synced yet");
  assert.equal(alert, null, "no alert renders without an error");
  assert.equal(button.type, "button");
  assert.equal(button.props.type, "button");
  assert.equal(button.props.disabled, false);
  assert.equal(button.props.children, "Sync now");
  assert.deepEqual(syncNowCalls, [], "nothing syncs before the button is pressed");
});

await test("a synced state shows the locale last-synced line, the error as an alert, and a disabled Syncing button", () => {
  const when = "2026-12-01T15:30:00.000Z";
  resetState({ lastSyncedAt: when, isSyncing: true, error: "Network unreachable" });
  const { line, alert, button } = renderSection();
  assert.equal(line.props.children, `Last synced ${new Date(when).toLocaleString("en-US")}`);
  assert.ok(alert, "the error renders");
  assert.equal(alert.type, "p");
  assert.equal(alert.props.role, "alert");
  assert.equal(alert.props.children, "Network unreachable");
  assert.equal(button.props.disabled, true, "the button is disabled while a sync runs");
  assert.equal(button.props.children, "Syncing…");
});

await test("the effect subscribes, a controller notification re-renders the new state, and cleanup unsubscribes", () => {
  resetState({ lastSyncedAt: null, isSyncing: false, error: null });
  renderSection();
  assert.ok(pendingEffect, "the section registered an effect");
  const cleanup = pendingEffect();
  assert.equal(listeners.size, 1, "running the effect subscribes to the controller");
  controllerState = { lastSyncedAt: "2026-12-02T09:00:00.000Z", isSyncing: false, error: null };
  for (const listener of listeners) {
    listener();
  }
  const { line } = renderSection();
  assert.match(String(line.props.children), /^Last synced /, "the re-render shows the new state");
  assert.equal(typeof cleanup, "function");
  (cleanup as () => void)();
  assert.equal(listeners.size, 0, "the effect cleanup unsubscribes");
});

await test("pressing the button calls syncNow on the controller", async () => {
  resetState({ lastSyncedAt: null, isSyncing: false, error: null });
  const { button } = renderSection();
  (button.props.onClick as () => void)();
  await flush();
  assert.deepEqual(syncNowCalls, ["syncNow"]);
});

await test("a rejected syncNow is swallowed — no throw, no unhandled rejection", async () => {
  resetState({ lastSyncedAt: null, isSyncing: false, error: null });
  syncNowBehavior = () => Promise.reject(new Error("sync failed"));
  const { button } = renderSection();
  (button.props.onClick as () => void)();
  await flush();
  assert.deepEqual(syncNowCalls, ["syncNow"], "the press still reached the controller");
});
