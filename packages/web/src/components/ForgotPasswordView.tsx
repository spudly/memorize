import { useState, type FC } from "react";
import { ForgotPasswordPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { useAuthAction } from "../auth/useAuthAction";
import { AUTH_HREFS } from "../lib/auth";

import EmailConfirmationView from "./EmailConfirmationView";

type Props = Record<string, never>;

/**
 * Password-reset request view (#149 T2): a thin host over the DS
 * ForgotPasswordPage. Submitting emails a reset link; the link
 * lands on /reset-password, whose view completes the flow. The
 * confirmation renders whether or not the address has an account,
 * so the view never reveals which emails exist.
 */
const ForgotPasswordView: FC<Props> = () => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { loading, error, run } = useAuthAction(() => {
    setSent(true);
  });

  if (sent) {
    return (
      <EmailConfirmationView
        title={i18n._({ id: "auth.checkEmail.title", message: "Check your email" })}
        body={i18n._({
          id: "auth.resetCheckEmail.body",
          message: "We emailed you a password reset link. Open it to choose a new password.",
        })}
        backLabel={i18n._({ id: "auth.backToSignIn", message: "Back to sign in" })}
        backHref={AUTH_HREFS.signIn}
      />
    );
  }

  return (
    <ForgotPasswordPage
      email={email}
      onEmailChange={setEmail}
      loading={loading}
      error={error}
      onSubmit={() => {
        run(() => auth.resetPassword(email.trim()));
      }}
      signInHref={AUTH_HREFS.signIn}
    />
  );
};

export default ForgotPasswordView;
