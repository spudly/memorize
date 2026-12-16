/**
 * Native AuthProvider tests (#149 T2), in the app package's Jest
 * style: the provider hands the app-wide auth store to its subtree
 * through context, useAuthStore reads that store back out (the
 * context default is the same store), and useAuth subscribes to
 * the store and returns its current state. React's `use` /
 * `useSyncExternalStore` are stubbed so the hooks run outside a
 * renderer, and AsyncStorage is mocked in-memory (its published
 * entry is ESM-only and cannot load in Jest's CommonJS registry).
 */
import type { ReactElement } from "react";

import { AuthProvider, useAuth, useAuthStore } from "./AuthProvider";
import { authStore } from "./client";

jest.mock("@react-native-async-storage/async-storage", () => {
  const map = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: (key: string) => Promise.resolve(map.get(key) ?? null),
      setItem: (key: string, value: string) => {
        map.set(key, value);
        return Promise.resolve();
      },
      removeItem: (key: string) => {
        map.delete(key);
        return Promise.resolve();
      },
    },
  };
});

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  return {
    ...actual,
    use: (context: { _currentValue: unknown }) => context._currentValue,
    useSyncExternalStore: (
      subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => unknown,
    ) => {
      subscribe(jest.fn());
      return getSnapshot();
    },
  };
});

const renderProvider = AuthProvider as unknown as (props: {
  children: unknown;
}) => ReactElement<{ value: unknown; children: unknown }>;

describe("AuthProvider", () => {
  it("provides the app-wide auth store to its children", () => {
    const tree = renderProvider({ children: "subtree" });
    expect(tree.props.value).toBe(authStore);
    expect(tree.props.children).toBe("subtree");
  });
});

describe("useAuthStore", () => {
  it("returns the app-wide auth store from context", () => {
    expect(useAuthStore()).toBe(authStore);
  });
});

describe("useAuth", () => {
  it("subscribes to the store and returns its settled signed-out state", async () => {
    const subscribeSpy = jest.spyOn(authStore, "subscribe");
    await authStore.ready;
    expect(useAuth()).toEqual({ session: null, isLoading: false });
    expect(subscribeSpy).toHaveBeenCalledWith(expect.any(Function));
    subscribeSpy.mockRestore();
  });
});
