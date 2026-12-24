/**
 * Native ResetPasswordScreen tests (#149 T2), in the app package's
 * Jest style: submitting updates the password exactly as typed, a
 * success flips to the password-updated confirmation, an error result
 * surfaces through the error state, and a rejection surfaces the
 * generic failure message. The DS pages, auth provider, and Lingui
 * are mocked; useState is stubbed with value overrides and setters.
 */
import { AuthConfirmationPage, ResetPasswordPage } from "@spudly/ui/pages";
import type { ReactElement } from "react";
import * as React from "react";

import { useAuthStore } from "../auth/AuthProvider";

import ResetPasswordScreen from "./ResetPasswordScreen";

jest.mock("@spudly/ui/pages", () => {
  function MockResetPasswordPage(): null {
    return null;
  }
  function MockAuthConfirmationPage(): null {
    return null;
  }
  return {
    __esModule: true,
    ResetPasswordPage: MockResetPasswordPage,
    AuthConfirmationPage: MockAuthConfirmationPage,
  };
});

jest.mock("@lingui/react", () => ({
  useLingui: () => ({
    i18n: {
      _: (descriptor: { message: string }) => descriptor.message,
    },
  }),
}));

jest.mock("../auth/AuthProvider", () => ({
  useAuthStore: jest.fn(),
}));

jest.mock("../auth/client", () => ({
  AUTH_HREFS: {
    signIn: "emindray://sign-in",
    signUp: "emindray://sign-up",
    forgotPassword: "emindray://forgot-password",
    resetPassword: "emindray://reset-password",
    settings: "emindray://settings",
  },
}));

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");
  const values: unknown[] = [];
  const setters: jest.Mock[] = [];
  return {
    ...actual,
    useState: (initial: unknown) => {
      const index = setters.length;
      const setter = jest.fn();
      setters.push(setter);
      const value = values[index] === undefined ? initial : values[index];
      return [value, setter];
    },
    __values: values,
    __setters: setters,
  };
});

type HookReact = {
  __values: unknown[];
  __setters: jest.Mock[];
};

const hookReact = React as unknown as HookReact;
const mockUseAuthStore = useAuthStore as jest.Mock;

type PageProps = {
  password?: string;
  loading?: boolean;
  error?: string | null;
  onSubmit?: () => void;
  title?: string;
  body?: string;
  backLabel?: string;
  backHref?: string;
};

const renderScreen = ResetPasswordScreen as unknown as () => ReactElement<PageProps>;

// useState order in the screen: password, loading, error, updated.
const PASSWORD_SETTER = 0;
const LOADING_SETTER = 1;
const ERROR_SETTER = 2;
const UPDATED_SETTER = 3;
const UPDATED_VALUE = 3;

function authDouble() {
  const updatePassword = jest.fn(() => Promise.resolve({ error: null as string | null }));
  mockUseAuthStore.mockReturnValue({ updatePassword });
  return { updatePassword };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("ResetPasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__values.length = 0;
    hookReact.__setters.length = 0;
  });

  it("renders the reset-password page with empty state", () => {
    authDouble();
    const tree = renderScreen();
    expect(tree.type).toBe(ResetPasswordPage);
    expect(tree.props.password).toBe("");
    expect(tree.props.loading).toBe(false);
    expect(tree.props.error).toBeNull();
    expect(tree.props.onSubmit).toEqual(expect.any(Function));
    expect(hookReact.__setters[PASSWORD_SETTER]).toBeDefined();
  });

  it("submitting updates the password as typed and flips to updated on success", async () => {
    const { updatePassword } = authDouble();
    hookReact.__values[PASSWORD_SETTER] = " new-password ";
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(updatePassword).toHaveBeenCalledWith(" new-password ");
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenLastCalledWith(false);
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenCalledWith(null);
    expect(hookReact.__setters[UPDATED_SETTER]).toHaveBeenCalledWith(true);
  });

  it("an error result surfaces through the error state and never flips to updated", async () => {
    const { updatePassword } = authDouble();
    updatePassword.mockResolvedValue({ error: "Password is too weak" });
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith("Password is too weak");
    expect(hookReact.__setters[UPDATED_SETTER]).not.toHaveBeenCalled();
  });

  it("a rejected request surfaces the generic failure message", async () => {
    const { updatePassword } = authDouble();
    updatePassword.mockRejectedValue(new Error("network down"));
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(
      "Something went wrong. Try again.",
    );
    expect(hookReact.__setters[UPDATED_SETTER]).not.toHaveBeenCalled();
  });

  it("once updated, renders the password-updated confirmation back to settings", () => {
    authDouble();
    hookReact.__values[UPDATED_VALUE] = true;
    const tree = renderScreen();
    expect(tree.type).toBe(AuthConfirmationPage);
    expect(tree.props.title).toBe("Password updated");
    expect(tree.props.body).toBe(
      "Your password has been updated. You can keep using Emindray.",
    );
    expect(tree.props.backLabel).toBe("Back to settings");
    expect(tree.props.backHref).toBe("emindray://settings");
  });
});
