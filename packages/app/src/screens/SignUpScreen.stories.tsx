import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { AuthProvider } from "../auth/AuthProvider";
import { i18n } from "../locales/i18n";

import SignUpScreen from "./SignUpScreen";

/**
 * Stories for SignUpScreen (#211 tranche 21) — the
 * create-account screen (#149 T2), a thin host over the DS
 * SignUpPage: the host keeps the display-name, email, and
 * password state and the sign-up call, the page renders the
 * form. The check-your-email confirmation only appears after
 * a submit resolves against the auth store with no session,
 * so the story covers the form state the screen opens in —
 * the confirmation surface is the DS AuthConfirmationPage's
 * own story territory. The screen reads the auth store
 * through AuthProvider and translates through Lingui, so
 * the story renders inside the same providers App supplies.
 */
const meta: Meta<typeof SignUpScreen> = {
  title: "Host/SignUpScreen",
  component: SignUpScreen,
};

export default meta;
type Story = StoryObj<typeof SignUpScreen>;

/** The create-account form as the screen opens. */
export const Default: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <SignUpScreen />
      </AuthProvider>
    </I18nProvider>
  ),
};
