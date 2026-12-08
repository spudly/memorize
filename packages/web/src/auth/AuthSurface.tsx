import { lazy, type FC } from "react";

// Code-split the auth surfaces (memorize#54, Option B): they load on
// first navigation to an auth path, like the other non-initial views.
const SignInView = lazy(() => import("../components/SignInView"));
const SignUpView = lazy(() => import("../components/SignUpView"));
const ForgotPasswordView = lazy(() => import("../components/ForgotPasswordView"));
const ResetPasswordView = lazy(() => import("../components/ResetPasswordView"));

/** The auth destinations on web (#149 T2): the @spudly/ui auth pages link to these paths. */
export type AuthRoute = "sign-in" | "sign-up" | "forgot-password" | "reset-password";

const AUTH_PATHS: Record<string, AuthRoute> = {
  "/sign-in": "sign-in",
  "/sign-up": "sign-up",
  "/forgot-password": "forgot-password",
  "/reset-password": "reset-password",
};

/** The auth route a pathname names, or null for every other path. */
export function authRouteFromPath(pathname: string): AuthRoute | null {
  return AUTH_PATHS[pathname.replace(/\/$/, "") || "/"] ?? null;
}

type Props = {
  /** The auth destination the path named. */
  route: AuthRoute;
  /** Closes the auth surface (a successful sign-in returns to the shell). */
  onClose: () => void;
};

/**
 * The auth override surface (#149 T2): an auth path replaces the
 * tab content the way a drill path does, inside the same shell.
 */
const AuthSurface: FC<Props> = ({ route, onClose }) => {
  switch (route) {
    case "sign-in": {
      return <SignInView onSignedIn={onClose} />;
    }
    case "sign-up": {
      return <SignUpView onSignedIn={onClose} />;
    }
    case "forgot-password": {
      return <ForgotPasswordView />;
    }
    case "reset-password": {
      return <ResetPasswordView />;
    }
  }
};

export default AuthSurface;
