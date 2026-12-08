import type { FC } from "react";

import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/ResetPasswordScreen";
import SignInScreen from "../screens/SignInScreen";
import SignUpScreen from "../screens/SignUpScreen";

import type { AuthRoute } from "./authLink";

type Props = {
  /** The auth destination the deep link named. */
  route: AuthRoute;
  /** Closes the auth surface (a successful sign-in returns to the shell). */
  onClose: () => void;
};

/**
 * The auth override surface (#149 T2): an auth deep link replaces
 * the tab content the way a drill link does, inside the same shell.
 */
const AuthSurface: FC<Props> = ({ route, onClose }) => {
  switch (route) {
    case "sign-in": {
      return <SignInScreen onSignedIn={onClose} />;
    }
    case "sign-up": {
      return <SignUpScreen onSignedIn={onClose} />;
    }
    case "forgot-password": {
      return <ForgotPasswordScreen />;
    }
    case "reset-password": {
      return <ResetPasswordScreen />;
    }
  }
};

export default AuthSurface;
