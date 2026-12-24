import { useState, type FC } from "react";
import { AuthConfirmationPage, SignUpPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { AUTH_HREFS } from "../auth/client";

type Props = {
  /** Invoked when sign-up returns a session (email confirmation off). */
  onSignedIn?: () => void;
};

/**
 * Create-account screen (#149 T2): a thin host over the DS
 * SignUpPage, mirroring Eciperay's SignUpScreen. Email/password
 * only (Stephen's Q2(a)); the display name crosses to Supabase as
 * profile metadata. With email confirmation on, sign-up returns no
 * session and the screen lands on the check-your-email confirmation.
 */
const SignUpScreen: FC<Props> = ({ onSignedIn }) => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const handleSubmit = (): void => {
    setLoading(true);
    setError(null);
    auth.signUp(email.trim(), password, displayName.trim() || undefined).then(
      (result) => {
        setLoading(false);
        if (result.error) {
          setError(result.error);
        } else if (auth.getState().session) {
          onSignedIn?.();
        } else {
          setConfirming(true);
        }
      },
      () => {
        setLoading(false);
        setError("Something went wrong. Try again.");
      },
    );
  };

  if (confirming) {
    return (
      <AuthConfirmationPage
        title={i18n._({ id: "auth.checkEmail.title", message: "Check your email" })}
        body={i18n._({
          id: "auth.signUpCheckEmail.body",
          message: "We emailed you a confirmation link. Confirm your account, then sign in.",
        })}
        backLabel={i18n._({ id: "auth.backToSignIn", message: "Back to sign in" })}
        backHref={AUTH_HREFS.signIn}
      />
    );
  }

  return (
    <SignUpPage
      displayName={displayName}
      email={email}
      password={password}
      onDisplayNameChange={setDisplayName}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      loading={loading}
      error={error}
      onSubmit={handleSubmit}
      signInHref={AUTH_HREFS.signIn}
    />
  );
};

export default SignUpScreen;
