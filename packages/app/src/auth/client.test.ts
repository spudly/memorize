/**
 * Native auth client tests (#149 T2), in the app package's Jest
 * style: the deep-link hrefs the auth screens route on, and the
 * app-wide store's signed-out state in an unconfigured build (the
 * test env sets no EXPO_PUBLIC_* values, so no Supabase client is
 * created). AsyncStorage is mocked in-memory — its published
 * entry is ESM-only and cannot load in Jest's CommonJS registry.
 */
import { AUTH_HREFS, authStore } from "./client";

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

describe("AUTH_HREFS", () => {
  it("names the deep link for every auth destination", () => {
    expect(AUTH_HREFS).toEqual({
      signIn: "emindray://sign-in",
      signUp: "emindray://sign-up",
      forgotPassword: "emindray://forgot-password",
      resetPassword: "emindray://reset-password",
      settings: "emindray://settings",
    });
  });
});

describe("authStore in an unconfigured build", () => {
  it("exists and settles signed out with no session", async () => {
    await authStore.ready;
    expect(authStore.getState()).toEqual({ session: null, isLoading: false });
  });

  it("reports accounts as not configured for auth actions", async () => {
    await expect(authStore.signIn("ada@example.com", "pw")).resolves.toEqual({
      error: "Accounts are not configured in this build.",
    });
    expect(authStore.getState().session).toBeNull();
  });
});
