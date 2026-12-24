/**
 * Native ForgotPasswordScreen tests (#149 T2), in the app package's
 * Jest style: submitting requests a reset for the trimmed email, a
 * success flips to the check-your-email confirmation, an error result
 * surfaces through the error state, and a rejection surfaces the
 * generic failure message. The DS pages, auth provider, and Lingui
 * are mocked; useState is stubbed with value overrides and setters.
 */
import { AuthConfirmationPage, ForgotPasswordPage } from "@spudly/ui/pages";
import type { ReactElement } from "react";
import * as React from "react";

import { useAuthStore } from "../auth/AuthProvider";

import ForgotPasswordScreen from "./ForgotPasswordScreen";

jest.mock("@spudly/ui/pages", () => {
  function MockForgotPasswordPage(): null {
    return null;
  }
  function MockAuthConfirmationPage(): null {
    return null;
  }
  return {
    __esModule: true,
    ForgotPasswordPage: MockForgotPasswordPage,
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
  email?: string;
  loading?: boolean;
  error?: string | null;
  onSubmit?: () => void;
  signInHref?: string;
  title?: string;
  body?: string;
  backLabel?: string;
  backHref?: string;
};

const renderScreen = ForgotPasswordScreen as unknown as () => ReactElement<PageProps>;

// useState order in the screen: email, loading, error, sent.
const EMAIL_SETTER = 0;
const LOADING_SETTER = 1;
const ERROR_SETTER = 2;
const SENT_SETTER = 3;
const SENT_VALUE = 3;

function authDouble() {
  const resetPassword = jest.fn(() => Promise.resolve({ error: null as string | null }));
  mockUseAuthStore.mockReturnValue({ resetPassword });
  return { resetPassword };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("ForgotPasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__values.length = 0;
    hookReact.__setters.length = 0;
  });

  it("renders the forgot-password page with empty state and the sign-in href", () => {
    authDouble();
    const tree = renderScreen();
    expect(tree.type).toBe(ForgotPasswordPage);
    expect(tree.props.email).toBe("");
    expect(tree.props.loading).toBe(false);
    expect(tree.props.error).toBeNull();
    expect(tree.props.signInHref).toBe("emindray://sign-in");
    expect(tree.props.onSubmit).toEqual(expect.any(Function));
    expect(hookReact.__setters[EMAIL_SETTER]).toBeDefined();
  });

  it("submitting requests a reset for the trimmed email and flips to sent on success", async () => {
    const { resetPassword } = authDouble();
    hookReact.__values[EMAIL_SETTER] = "  user@example.com  ";
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(resetPassword).toHaveBeenCalledWith("user@example.com");
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenLastCalledWith(false);
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenCalledWith(null);
    expect(hookReact.__setters[SENT_SETTER]).toHaveBeenCalledWith(true);
  });

  it("an error result surfaces through the error state and never flips to sent", async () => {
    const { resetPassword } = authDouble();
    resetPassword.mockResolvedValue({ error: "Too many requests" });
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith("Too many requests");
    expect(hookReact.__setters[SENT_SETTER]).not.toHaveBeenCalled();
  });

  it("a rejected request surfaces the generic failure message", async () => {
    const { resetPassword } = authDouble();
    resetPassword.mockRejectedValue(new Error("network down"));
    const tree = renderScreen();
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(
      "Something went wrong. Try again.",
    );
    expect(hookReact.__setters[SENT_SETTER]).not.toHaveBeenCalled();
  });

  it("once sent, renders the check-your-email confirmation back to sign in", () => {
    authDouble();
    hookReact.__values[SENT_VALUE] = true;
    const tree = renderScreen();
    expect(tree.type).toBe(AuthConfirmationPage);
    expect(tree.props.title).toBe("Check your email");
    expect(tree.props.body).toBe(
      "We emailed you a password reset link. Open it to choose a new password.",
    );
    expect(tree.props.backLabel).toBe("Back to sign in");
    expect(tree.props.backHref).toBe("emindray://sign-in");
  });
});
