/**
 * Native useSyncController tests (#149 T3), in the app package's
 * Jest style: the hook creates the controller once for the store
 * through the app factory and returns it (or null), subscribes to
 * AppState so returning to the foreground triggers a sync, and on
 * cleanup removes the subscription and disposes the controller.
 * React's useMemo / useEffect and React Native's AppState are
 * stubbed so the hook can run outside a renderer.
 */
import type { MemorizeStore, SyncController } from "@emindray/client";
import * as React from "react";
import * as ReactNative from "react-native";

import { createAppSyncController } from "./syncClient";
import { useSyncController } from "./useSyncController";

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  const effects: EffectFn[] = [];
  return {
    ...actual,
    useMemo: (factory: () => unknown) => factory(),
    useEffect: (effect: EffectFn) => {
      effects.push(effect);
    },
    __effects: effects,
  };
});

jest.mock("react-native", () => ({
  AppState: {
    addEventListener: jest.fn(),
  },
}));

jest.mock("./syncClient", () => ({
  createAppSyncController: jest.fn(),
}));

type EffectFn = () => (() => void) | undefined;

type HookReact = {
  __effects: EffectFn[];
};

const effects = (React as unknown as HookReact).__effects;
const mockCreate = createAppSyncController as jest.Mock;
const mockAddEventListener = (
  ReactNative as unknown as { AppState: { addEventListener: jest.Mock } }
).AppState.addEventListener;

function controllerDouble() {
  const syncNowMock = jest.fn(() => Promise.resolve());
  const disposeMock = jest.fn();
  const controller = {
    syncNow: syncNowMock,
    dispose: disposeMock,
    getState: () => ({ lastSyncedAt: null, isSyncing: false, error: null }),
    subscribe: () => jest.fn(),
  } as unknown as SyncController;
  return { controller, syncNowMock, disposeMock };
}

function useSyncControllerHarness(store: MemorizeStore) {
  const remove = jest.fn();
  let listener: ((nextState: string) => void) | null = null;
  mockAddEventListener.mockImplementation((_event: string, cb: (nextState: string) => void) => {
    listener = cb;
    return { remove };
  });
  const controller = useSyncController(store);
  return {
    controller,
    remove,
    runEffect: () => effects.at(-1)?.(),
    fireAppState: (nextState: string) => {
      listener?.(nextState);
    },
  };
}

describe("useSyncController", () => {
  const store = {} as unknown as MemorizeStore;

  beforeEach(() => {
    jest.clearAllMocks();
    effects.length = 0;
  });

  it("creates the controller through the app factory for the store and returns it", () => {
    const { controller } = controllerDouble();
    mockCreate.mockReturnValue(controller);
    const harness = useSyncControllerHarness(store);
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(store);
    expect(harness.controller).toBe(controller);
  });

  it("returns null when the factory has no controller for the store", () => {
    mockCreate.mockReturnValue(null);
    const harness = useSyncControllerHarness(store);
    expect(harness.controller).toBeNull();
  });

  it("syncs when the app returns to the foreground, and only then", () => {
    const { controller, syncNowMock } = controllerDouble();
    mockCreate.mockReturnValue(controller);
    const harness = useSyncControllerHarness(store);
    harness.runEffect();
    expect(mockAddEventListener).toHaveBeenCalledWith("change", expect.any(Function));
    harness.fireAppState("background");
    expect(syncNowMock).not.toHaveBeenCalled();
    harness.fireAppState("active");
    expect(syncNowMock).toHaveBeenCalledTimes(1);
  });

  it("a foreground sync with no controller is a no-op, and cleanup still removes the subscription", () => {
    mockCreate.mockReturnValue(null);
    const harness = useSyncControllerHarness(store);
    const cleanup = harness.runEffect();
    expect(() => {
      harness.fireAppState("active");
    }).not.toThrow();
    expect(() => cleanup?.()).not.toThrow();
    expect(harness.remove).toHaveBeenCalledTimes(1);
  });

  it("cleanup removes the AppState subscription and disposes the controller", () => {
    const { controller, disposeMock } = controllerDouble();
    mockCreate.mockReturnValue(controller);
    const harness = useSyncControllerHarness(store);
    const cleanup = harness.runEffect();
    cleanup?.();
    expect(harness.remove).toHaveBeenCalledTimes(1);
    expect(disposeMock).toHaveBeenCalledTimes(1);
  });
});
