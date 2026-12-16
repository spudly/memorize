/**
 * Native SyncSection tests (#149 T3), in the app package's Jest
 * style: the section renders the sync title, the not-synced line
 * before any sync and the locale-formatted last-synced line after
 * one, the last sync error only when there is one, and the Sync
 * now trigger — enabled with its idle label, disabled with the
 * syncing label while a sync runs, and invoking the controller's
 * syncNow on press, whose rejection is swallowed because the
 * controller captures failures into its state. React Native's
 * primitives are mocked, and React's useSyncExternalStore is
 * stubbed to read the controller's snapshot directly so the
 * section can be called outside a renderer.
 */
import type { SyncController, SyncControllerState } from "@emindray/client";
import type { ReactElement } from "react";
import { Pressable, Text, View } from "react-native";

import { i18n } from "../locales/i18n";

import SyncSection from "./SyncSection";

jest.mock("react-native", () => {
  function MockView(): null {
    return null;
  }
  function MockText(): null {
    return null;
  }
  function MockPressable(): null {
    return null;
  }
  return {
    __esModule: true,
    View: MockView,
    Text: MockText,
    Pressable: MockPressable,
  };
});

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    useSyncExternalStore: (
      _subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => unknown,
    ) => getSnapshot(),
  };
});

type SectionProps = {
  children?: unknown;
  accessibilityLabel?: string;
  accessibilityRole?: string;
  disabled?: boolean;
  onPress?: () => void;
};

const renderSection = SyncSection as unknown as (props: {
  controller: SyncController;
}) => ReactElement<SectionProps>;

function controllerDouble(state: SyncControllerState) {
  const syncNow = jest.fn(() => Promise.resolve(true));
  const controller = {
    getState: () => state,
    subscribe: jest.fn(() => () => {
      // No listeners in the double.
    }),
    syncNow,
    dispose: jest.fn(),
  } as unknown as SyncController;
  return { controller, syncNow };
}

function childElements(tree: ReactElement<SectionProps>): (ReactElement<SectionProps> | null)[] {
  const children = tree.props.children;
  const list = Array.isArray(children) ? children : [children];
  return list as (ReactElement<SectionProps> | null)[];
}

function textContents(tree: ReactElement<SectionProps>): unknown[] {
  return childElements(tree)
    .filter((element) => element?.type === Text)
    .map((element) => element?.props.children);
}

function pressableOf(tree: ReactElement<SectionProps>): ReactElement<SectionProps> | undefined {
  return childElements(tree).find((element) => element?.type === Pressable) ?? undefined;
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("SyncSection", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the title and the not-synced line before any sync, with no error line", () => {
    const { controller } = controllerDouble({ lastSyncedAt: null, isSyncing: false, error: null });
    const tree = renderSection({ controller });
    expect(tree.type).toBe(View);
    expect(textContents(tree)).toEqual(["Sync", "Not synced yet"]);
    expect(childElements(tree)).toHaveLength(4);
    expect(childElements(tree)[2]).toBeNull();
    expect(childElements(tree)[3]?.type).toBe(Pressable);
  });

  it("renders the last-synced line with the locale-formatted date and the error when there is one", () => {
    const lastSyncedAt = "2026-12-01T12:00:00.000Z";
    const { controller } = controllerDouble({
      lastSyncedAt,
      isSyncing: false,
      error: "Sync failed: offline",
    });
    const tree = renderSection({ controller });
    expect(textContents(tree)).toEqual([
      "Sync",
      `Last synced ${new Date(lastSyncedAt).toLocaleString(i18n.locale)}`,
      "Sync failed: offline",
    ]);
  });

  it("the trigger is enabled with the idle label while no sync runs", () => {
    const { controller } = controllerDouble({ lastSyncedAt: null, isSyncing: false, error: null });
    const pressable = pressableOf(renderSection({ controller }));
    expect(pressable?.props.accessibilityLabel).toBe("Sync now");
    expect(pressable?.props.accessibilityRole).toBe("button");
    expect(pressable?.props.disabled).toBe(false);
    const label = pressable?.props.children as ReactElement<SectionProps>;
    expect(label.type).toBe(Text);
    expect(label.props.children).toBe("Sync now");
  });

  it("the trigger is disabled with the syncing label while a sync runs", () => {
    const { controller } = controllerDouble({ lastSyncedAt: null, isSyncing: true, error: null });
    const pressable = pressableOf(renderSection({ controller }));
    expect(pressable?.props.disabled).toBe(true);
    const label = pressable?.props.children as ReactElement<SectionProps>;
    expect(label.props.children).toBe("Syncing…");
  });

  it("pressing the trigger invokes the controller's syncNow", async () => {
    const { controller, syncNow } = controllerDouble({
      lastSyncedAt: null,
      isSyncing: false,
      error: null,
    });
    const pressable = pressableOf(renderSection({ controller }));
    pressable?.props.onPress?.();
    await flush();
    expect(syncNow).toHaveBeenCalledTimes(1);
  });

  it("a rejected syncNow is swallowed — the controller captures failures into its state", async () => {
    const { controller, syncNow } = controllerDouble({
      lastSyncedAt: null,
      isSyncing: false,
      error: null,
    });
    syncNow.mockRejectedValue(new Error("offline"));
    const pressable = pressableOf(renderSection({ controller }));
    expect(() => {
      pressable?.props.onPress?.();
    }).not.toThrow();
    await flush();
    expect(syncNow).toHaveBeenCalledTimes(1);
  });
});
