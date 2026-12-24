/**
 * Native SignInScreen tests (#149 T2), in the app package's Jest
 * style: submitting signs in with the trimmed email and the password
 * as typed, a success invokes onSignedIn, an error result surfaces
 * through the error state, and a rejection surfaces the generic
 * failure message. The DS page and auth provider are mocked;
 * useState is stubbed with value overrides and recorded setters.
 */
import { SignInPage } from "@spudly/ui/pages";
import type { ReactElement } from "react";
import * as React from "react";

import { useAuthStore } from "../auth/AuthProvider";

import SignInScreen from "./SignInScreen";

jest.mock("@spudly/ui/pages", () => {
  function MockSignInPage(): null {
    return null;
  }
  return { __esModule: true, SignInPage: MockSignInPage };
});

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
  password?: string;
  loading?: boolean;
  error?: string | null;
  onSubmit?: () => void;
  signUpHref?: string;
  forgotPasswordHref?: string;
};

const renderScreen = SignInScreen as unknown as (props: {
  onSignedIn?: () => void;
}) => ReactElement<PageProps>;

// useState order in the screen: email, password, loading, error.
const EMAIL_VALUE = 0;
const PASSWORD_VALUE = 1;
const LOADING_SETTER = 2;
const ERROR_SETTER = 3;

function authDouble() {
  const signIn = jest.fn(() => Promise.resolve({ error: null as string | null }));
  mockUseAuthStore.mockReturnValue({ signIn });
  return { signIn };
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
}

describe("SignInScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hookReact.__values.length = 0;
    hookReact.__setters.length = 0;
  });

  it("renders the sign-in page with empty state and the auth hrefs", () => {
    authDouble();
    const tree = renderScreen({});
    expect(tree.type).toBe(SignInPage);
    expect(tree.props.email).toBe("");
    expect(tree.props.password).toBe("");
    expect(tree.props.loading).toBe(false);
    expect(tree.props.error).toBeNull();
    expect(tree.props.signUpHref).toBe("emindray://sign-up");
    expect(tree.props.forgotPasswordHref).toBe("emindray://forgot-password");
    expect(tree.props.onSubmit).toEqual(expect.any(Function));
  });

  it("submitting signs in with the trimmed email and invokes onSignedIn on success", async () => {
    const { signIn } = authDouble();
    hookReact.__values[EMAIL_VALUE] = "  user@example.com  ";
    hookReact.__values[PASSWORD_VALUE] = "secret";
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(signIn).toHaveBeenCalledWith("user@example.com", "secret");
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenCalledWith(true);
    expect(hookReact.__setters[LOADING_SETTER]).toHaveBeenLastCalledWith(false);
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenCalledWith(null);
    expect(onSignedIn).toHaveBeenCalledTimes(1);
  });

  it("a success without an onSignedIn prop does not throw", async () => {
    authDouble();
    const tree = renderScreen({});
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(null);
  });

  it("an error result surfaces through the error state and skips onSignedIn", async () => {
    const { signIn } = authDouble();
    signIn.mockResolvedValue({ error: "Invalid credentials" });
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith("Invalid credentials");
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("a rejected request surfaces the generic failure message", async () => {
    const { signIn } = authDouble();
    signIn.mockRejectedValue(new Error("network down"));
    const onSignedIn = jest.fn();
    const tree = renderScreen({ onSignedIn });
    tree.props.onSubmit?.();
    await flush();
    expect(hookReact.__setters[ERROR_SETTER]).toHaveBeenLastCalledWith(
      "Something went wrong. Try again.",
    );
    expect(onSignedIn).not.toHaveBeenCalled();
  });
});
