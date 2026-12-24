import { useState, type FC } from "react";
import { AuthConfirmationPage, ForgotPasswordPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { AUTH_HREFS } from "../auth/client";

type Props = Record<string, never>;

/**
 * Password-reset request screen (#149 T2): a thin host over the DS
 * ForgotPasswordPage. Submitting emails a reset link; the link
 * lands on the reset-password deep link, whose screen completes
 * the flow. The confirmation renders whether or not the address
 * has an account, so the screen never reveals which emails exist.
 */
const ForgotPasswordScreen: FC<Props> = () => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (): void => {
    setLoading(true);
    setError(null);
    auth.resetPassword(email.trim()).then(
      (result) => {
        setLoading(false);
        if (result.error) {
          setError(result.error);
        } else {
          setSent(true);
        }
      },
      () => {
        setLoading(false);
        setError("Something went wrong. Try again.");
      },
    );
  };

  if (sent) {
    return (
      <AuthConfirmationPage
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
      onSubmit={handleSubmit}
      signInHref={AUTH_HREFS.signIn}
    />
  );
};

export default ForgotPasswordScreen;
