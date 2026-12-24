import { Suspense } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";
import { Text } from "@spudly/ui/widgets";

import { i18n } from "../locales/i18n";

import AuthSurface from "./AuthSurface";

/**
 * Stories for AuthSurface (#211 tranche 23) — the auth
 * override surface (#149 T2): an auth path replaces the tab
 * content inside the shell, dispatching the route to one of
 * the four code-split auth views. The views are lazy-loaded
 * (memorize#54), so every story wraps the surface in the
 * Suspense boundary the shell supplies in the app; the
 * views themselves are deterministic in Storybook's
 * unconfigured build — the auth store is signed out and
 * settled, so each view renders its initial form. The
 * surface renders inside the same I18nProvider App mounts,
 * because the password views read copy through Lingui.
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
      <Suspense fallback={<Text>{"Loading…"}</Text>}>
        <AuthSurface route={route} onClose={noop} />
      </Suspense>
    </I18nProvider>
  );
}

/** The sign-in route: the DS SignInPage behind the host's SignInView, empty credentials. */
export const SignIn: Story = {
  render: () => <Surface route="sign-in" />,
};

/** The sign-up route: the host's SignUpView with its initial form. */
export const SignUp: Story = {
  render: () => <Surface route="sign-up" />,
};

/** The forgot-password route: the host's ForgotPasswordView with its initial form. */
export const ForgotPassword: Story = {
  render: () => <Surface route="forgot-password" />,
};

/** The reset-password route: the host's ResetPasswordView with its initial form. */
export const ResetPassword: Story = {
  render: () => <Surface route="reset-password" />,
};
