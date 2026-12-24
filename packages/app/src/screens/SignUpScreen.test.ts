/**
 * Native SignUpScreen tests (#149 T2), in the app package's Jest
 * style: submitting signs up with the trimmed email, the password as
 * typed, and the trimmed display name (or undefined when blank) — a
 * returned session invokes onSignedIn, no session flips to the
 * check-your-email confirmation, an error surfaces as an error, and
 * a rejection surfaces the generic failure message. The DS pages,
 * auth provider, and Lingui are mocked; useState is stubbed.
 */
import { AuthConfirmationPage, SignUpPage } from "@spudly/ui/pages";
import type { ReactElement } from "react";
import * as React from "react";

import { useAuthStore } from "../auth/AuthProvider";

import SignUpScreen from "./SignUpScreen";

jest.mock("@spudly/ui/pages", () => {
  function MockSignUpPage(): null {
    return null;
  }
  function MockAuthConfirmationPage(): null {
    return null;
  }
  return {
    __esModule: true,
    SignUpPage: MockSignUpPage,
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
  displayName?: string;
  email?: string;
  password?: string;
  loading?: boolean;
  error?: string | null;
  onSubmit?: () => void;
  signInHref?: string;
  title?: string;
  body?: string;
  backLabel?: string;
  backHref?: string;
};

const renderScreen = SignUpScreen as unknown as (props: {
  onSignedIn?: () => void;
}) => ReactElement<PageProps>;

// useState order in the screen: displayName, email, password,
// loading, error, confirming.
const DISPLAY_NAME_VALUE = 0;
const EMAIL_VALUE = 1;
const PASSWORD_VALUE = 2;
const LOADING_SETTER = 3;
const ERROR_SETTER = 4;
const CONFIRMING_SETTER = 5;
const CONFIRMING_VALUE = 5;

function authDouble(session: unknown = null) {
  const signUp = jest.fn(() => Promise.resolve({ error: null as string | null }));
  mockUseAuthStore.mockReturnValue({
    signUp,
    getState: () => ({ session }),
  });
  return { signUp };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("SignUpScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__values.length = 0;
    hookReact.__setters.length = 0;
  });

  it("renders the sign-up page with empty state and the sign-in href", () => {
    authDouble();
    const tree = renderScreen({});
    expect(tree.type).toBe(SignUpPage);
    expect(tree.props.displayName).toBe("");
    expect(tree.props.email).toBe("");
    expect(tree.props.password).toBe("");
    expect(tree.props.loading).toBe(false);
    expect(tree.props.error).toBeNull();
    expect(tree.props.signInHref).toBe("emindray://sign-in");
    expect(tree.props.onSubmit).toEqual(expect.any(Function));
  });

  it("submitting signs up with trimmed email and display name, password as typed", async () => {
    const { signUp } = authDouble({ user: { email: "user@example.com" } });
    hookReact.__values[DISPLAY_NAME_VALUE] = "  Stephen  ";
    hookReact.__values[EMAIL_VALUE] = "  user@example.com  ";
    hookReact.__values[PASSWORD_VALUE] = " secret ";
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(signUp).toHaveBeenCalledWith("user@example.com", " secret ", "Stephen");
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenLastCalledWith(false);
    expect(onSignedIn).toHaveBeenCalledTimes(1);
    expect(hookReact.__setters[CONFIRMING_SETTER]).not.toHaveBeenCalled();
  });

  it("a blank display name crosses as undefined", async () => {
    const { signUp } = authDouble({ user: { email: "user@example.com" } });
    hookReact.__values[DISPLAY_NAME_VALUE] = "   ";
    const tree = renderScreen({});
    tree.props.onSubmit?.();
    await flush();
    expect(signUp).toHaveBeenCalledWith("", "", undefined);
  });

  it("a sign-up with no session flips to the confirmation instead of onSignedIn", async () => {
    authDouble();
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[CONFIRMING_SETTER]).toHaveBeenCalledWith(true);
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("an error result surfaces through the error state and flips nothing", async () => {
    const { signUp } = authDouble();
    signUp.mockResolvedValue({ error: "Email already registered" });
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(
      "Email already registered",
    );
    expect(hookReact.__setters[CONFIRMING_SETTER]).not.toHaveBeenCalled();
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("a rejected request surfaces the generic failure message", async () => {
    const { signUp } = authDouble();
    signUp.mockRejectedValue(new Error("network down"));
    const tree = renderScreen({});
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(
      "Something went wrong. Try again.",
    );
    expect(hookReact.__setters[CONFIRMING_SETTER]).not.toHaveBeenCalled();
  });

  it("once confirming, renders the check-your-email confirmation back to sign in", () => {
    authDouble();
    hookReact.__values[CONFIRMING_VALUE] = true;
    const tree = renderScreen({});
    expect(tree.type).toBe(AuthConfirmationPage);
    expect(tree.props.title).toBe("Check your email");
    expect(tree.props.body).toBe(
      "We emailed you a confirmation link. Confirm your account, then sign in.",
    );
    expect(tree.props.backLabel).toBe("Back to sign in");
    expect(tree.props.backHref).toBe("emindray://sign-in");
  });
});
