import { useState, type FC } from "react";
import { SignInPage } from "@spudly/ui/pages";

import { useAuthStore } from "../auth/AuthProvider";
import { useAuthAction } from "../auth/useAuthAction";
import { AUTH_HREFS } from "../lib/auth";

type Props = {
  /** Invoked after a successful sign-in (the host closes its auth surface). */
  onSignedIn?: () => void;
};

/**
 * Sign-in view (#149 T2): a thin host over the DS SignInPage,
 * mirroring Eciperay's SignInScreen structure — the host keeps the
 * credential state and the auth call, the page renders the form.
 * Navigation crosses as path hrefs, routed by App.
 */
const SignInView: FC<Props> = ({ onSignedIn }) => {
  const auth = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { loading, error, run } = useAuthAction(onSignedIn);

  return (
    <SignInPage
      email={email}
      password={password}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      loading={loading}
      error={error}
      onSubmit={() => {
        run(() => auth.signIn(email.trim(), password));
      }}
      signUpHref={AUTH_HREFS.signUp}
      forgotPasswordHref={AUTH_HREFS.forgotPassword}
    />
  );
};

export default SignInView;
