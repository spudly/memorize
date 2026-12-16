import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { i18n } from "../locales/i18n";

import { AuthProvider } from "./AuthProvider";
import AuthSurface from "./AuthSurface";

/**
 * Stories for AuthSurface (#211 tranche 20) — the auth override
 * surface (#149 T2): each auth deep-link route renders exactly
 * its screen inside the shell, the way App renders it. One
 * story per route, so the routing itself is the subject. The
 * screens read the auth store through AuthProvider (the
 * unconfigured Storybook build runs permanently signed out)
 * and three of them translate through Lingui, so each story
 * renders inside the same providers App supplies.
 */
const meta: Meta<typeof AuthSurface> = {
  title: "Host/AuthSurface",
  component: AuthSurface,
};

export default meta;
type Story = StoryObj<typeof AuthSurface>;

const noop = () => {
  /* noop */
};

function Surface({ route }: { route: "sign-in" | "sign-up" | "forgot-password" | "reset-password" }) {
  return (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <AuthSurface route={route} onClose={noop} />
      </AuthProvider>
    </I18nProvider>
  );
}

/** The sign-in route: the DS SignInPage behind SignInScreen. */
export const SignIn: Story = {
  render: () => <Surface route="sign-in" />,
};

/** The sign-up route: the DS SignUpPage behind SignUpScreen. */
export const SignUp: Story = {
  render: () => <Surface route="sign-up" />,
};

/** The forgot-password route: the DS ForgotPasswordPage behind ForgotPasswordScreen. */
export const ForgotPassword: Story = {
  render: () => <Surface route="forgot-password" />,
};

/** The reset-password route: the DS ResetPasswordPage behind ResetPasswordScreen. */
export const ResetPassword: Story = {
  render: () => <Surface route="reset-password" />,
};
