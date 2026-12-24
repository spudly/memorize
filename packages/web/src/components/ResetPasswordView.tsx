import { useState, type FC } from "react";
import { AuthConfirmationPage, ResetPasswordPage } from "@spudly/ui/pages";
import { useLingui } from "@lingui/react";

import { useAuthStore } from "../auth/AuthProvider";
import { useAuthAction } from "../auth/useAuthAction";
import { AUTH_HREFS } from "../lib/auth";

type Props = Record<string, never>;

/**
 * New-password view (#149 T2): a thin host over the DS
 * ResetPasswordPage, reached from the password-reset email's link
 * once Supabase has restored the recovery session (the web client
 * enables detectSessionInUrl). Submitting updates the signed-in
 * user's password.
 */
const ResetPasswordView: FC<Props> = () => {
  const { i18n } = useLingui();
  const auth = useAuthStore();
  const [password, setPassword] = useState("");
  const [updated, setUpdated] = useState(false);
  const { loading, error, run } = useAuthAction(() => {
    setUpdated(true);
  });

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
      onSubmit={() => {
        run(() => auth.updatePassword(password));
      }}
    />
  );
};

export default ResetPasswordView;
