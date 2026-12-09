import { createContext, use, useEffect, useState, type FC, type ReactNode } from "react";
import type { AuthState, AuthStore } from "@emindray/client";

import { authStore } from "../lib/auth";

const AuthContext = createContext<AuthStore>(authStore);
AuthContext.displayName = "AuthContext";

type Props = {
  /** The app subtree that reads auth state through {@link useAuth}. */
  children: ReactNode;
};

/**
 * Provides the app-wide auth store (#149 T2). The provider owns no
 * state of its own — the core auth store is the source of truth and
 * components read it through {@link useAuth}. Signed out (including
 * unconfigured builds) the app renders exactly as before T2.
 */
export const AuthProvider: FC<Props> = ({ children }) => {
  return <AuthContext value={authStore}>{children}</AuthContext>;
};

/** The auth store itself, for calling sign-in/sign-out actions. */
export function useAuthStore(): AuthStore {
  return use(AuthContext);
}

/** The current auth state: the session (or null) and whether the initial restore is still settling. */
export function useAuth(): AuthState {
  const store = useAuthStore();
  const [state, setState] = useState<AuthState>(() => store.getState());
  useEffect(
    () =>
      store.subscribe(() => {
        setState(store.getState());
      }),
    [store],
  );
  return state;
}
