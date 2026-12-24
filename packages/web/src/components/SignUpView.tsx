import { useState, type FC } from "react";
import { SignUpPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { useAuthAction } from "../auth/useAuthAction";
import { AUTH_HREFS } from "../lib/auth";

import EmailConfirmationView from "./EmailConfirmationView";

type Props = {
  /** Invoked when sign-up returns a session (email confirmation off). */
  onSignedIn?: () => void;
};

/**
 * Create-account view (#149 T2): a thin host over the DS SignUpPage,
 * mirroring Eciperay's SignUpScreen structure. Email/password only
 * (Stephen's Q2(a)); the display name crosses to Supabase as profile
 * metadata. With email confirmation on, sign-up returns no session
 * and the view lands on the check-your-email confirmation.
 */
const SignUpView: FC<Props> = ({ onSignedIn }) => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const { loading, error, run } = useAuthAction(() => {
    if (auth.getState().session) {
      onSignedIn?.();
    } else {
      setConfirming(true);
    }
  });

  if (confirming) {
    return (
      <EmailConfirmationView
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
      onSubmit={() => {
        run(() => auth.signUp(email.trim(), password, displayName.trim() || undefined));
      }}
      signInHref={AUTH_HREFS.signIn}
    />
  );
};

export default SignUpView;
