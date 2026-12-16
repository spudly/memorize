/**
 * Native AuthSurface tests (#149 T2), in the app package's Jest
 * style: each auth route renders exactly its screen, sign-in and
 * sign-up receive onClose as onSignedIn, and the password screens
 * receive no props. The four screens are mocked as marker
 * components so the routing is asserted on the returned element
 * tree, without rendering the screens themselves.
 */
import type { ReactElement } from "react";

import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/ResetPasswordScreen";
import SignInScreen from "../screens/SignInScreen";
import SignUpScreen from "../screens/SignUpScreen";

import type { AuthRoute } from "./authLink";
import AuthSurface from "./AuthSurface";

jest.mock("../screens/SignInScreen", () => {
  function MockSignInScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockSignInScreen };
});

jest.mock("../screens/SignUpScreen", () => {
  function MockSignUpScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockSignUpScreen };
});

jest.mock("../screens/ForgotPasswordScreen", () => {
  function MockForgotPasswordScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockForgotPasswordScreen };
});

jest.mock("../screens/ResetPasswordScreen", () => {
  function MockResetPasswordScreen(): null {
    return null;
  }
  return { __esModule: true, default: MockResetPasswordScreen };
});

const renderSurface = AuthSurface as unknown as (props: {
  route: AuthRoute;
  onClose: () => void;
}) => ReactElement<Record<string, unknown>>;

describe("AuthSurface", () => {
  it("renders SignInScreen for sign-in, wired to close on sign-in", () => {
    const onClose = jest.fn();
    const tree = renderSurface({ route: "sign-in", onClose });
    expect(tree.type).toBe(SignInScreen);
    expect(tree.props.onSignedIn).toBe(onClose);
  });

  it("renders SignUpScreen for sign-up, wired to close on sign-in", () => {
    const onClose = jest.fn();
    const tree = renderSurface({ route: "sign-up", onClose });
    expect(tree.type).toBe(SignUpScreen);
    expect(tree.props.onSignedIn).toBe(onClose);
  });

  it("renders ForgotPasswordScreen for forgot-password with no props", () => {
    const tree = renderSurface({ route: "forgot-password", onClose: jest.fn() });
    expect(tree.type).toBe(ForgotPasswordScreen);
    expect(tree.props).toEqual({});
  });

  it("renders ResetPasswordScreen for reset-password with no props", () => {
    const tree = renderSurface({ route: "reset-password", onClose: jest.fn() });
    expect(tree.type).toBe(ResetPasswordScreen);
    expect(tree.props).toEqual({});
  });
});
