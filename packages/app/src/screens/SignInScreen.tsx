import { useState, type FC } from "react";
import { SignInPage } from "@spudly/ui/pages";

import { useAuthStore } from "../auth/AuthProvider";
import { AUTH_HREFS } from "../auth/client";

type Props = {
  /** Invoked after a successful sign-in (the host closes its auth surface). */
  onSignedIn?: () => void;
};

/**
 * Sign-in screen (#149 T2): a thin host over the DS SignInPage,
 * mirroring Eciperay's SignInScreen — the host keeps the credential
 * state and the auth call, the page renders the form. Navigation
 * crosses as deep-link hrefs, routed by App.
 */
const SignInScreen: FC<Props> = ({ onSignedIn }) => {
  const auth = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (): void => {
    setLoading(true);
    setError(null);
    auth.signIn(email.trim(), password).then(
      (result) => {
        setLoading(false);
        if (result.error) {
          setError(result.error);
        } else {
          onSignedIn?.();
        }
      },
      () => {
        setLoading(false);
        setError("Something went wrong. Try again.");
      },
    );
  };

  return (
    <SignInPage
      email={email}
      password={password}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      loading={loading}
      error={error}
      onSubmit={handleSubmit}
      signUpHref={AUTH_HREFS.signUp}
      forgotPasswordHref={AUTH_HREFS.forgotPassword}
    />
  );
};

export default SignInScreen;
