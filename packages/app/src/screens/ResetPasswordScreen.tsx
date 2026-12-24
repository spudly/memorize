import { useState, type FC } from "react";
import { AuthConfirmationPage, ResetPasswordPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { AUTH_HREFS } from "../auth/client";

type Props = Record<string, never>;

/**
 * New-password screen (#149 T2): a thin host over the DS
 * ResetPasswordPage, reached from the password-reset email's deep
 * link once Supabase has restored the recovery session. Submitting
 * updates the signed-in user's password.
 */
const ResetPasswordScreen: FC<Props> = () => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = (): void => {
    setLoading(true);
    setError(null);
    auth.updatePassword(password).then(
      (result) => {
        setLoading(false);
        if (result.error) {
          setError(result.error);
        } else {
          setUpdated(true);
        }
      },
      () => {
        setLoading(false);
        setError("Something went wrong. Try again.");
      },
    );
  };

  if (updated) {
    return (
      <AuthConfirmationPage
        title={i18n._({ id: "auth.passwordUpdated.title", message: "Password updated" })}
        body={i18n._({
          id: "auth.passwordUpdated.body",
          message: "Your password has been updated. You can keep using Emindray.",
        })}
        backLabel={i18n._({ id: "auth.backToSettings", message: "Back to settings" })}
        backHref={AUTH_HREFS.settings}
      />
    );
  }

  return (
    <ResetPasswordPage
      password={password}
      onPasswordChange={setPassword}
      loading={loading}
      error={error}
      onSubmit={handleSubmit}
    />
  );
};

export default ResetPasswordScreen;
