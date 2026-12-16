import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { AuthProvider } from "../auth/AuthProvider";
import { i18n } from "../locales/i18n";

import ForgotPasswordScreen from "./ForgotPasswordScreen";

/**
 * Stories for ForgotPasswordScreen (#211 tranche 20) — the
 * password-reset request screen (#149 T2), a thin host over
 * the DS ForgotPasswordPage: the host keeps the email state
 * and the reset call, the page renders the form. The
 * check-your-email confirmation only appears after a submit
 * resolves against the auth store, so the story covers the
 * form state the screen opens in — the confirmation surface
 * is the DS AuthConfirmationPage's own story territory. The
 * screen reads the auth store through AuthProvider and
 * translates through Lingui, so the story renders inside the
 * same providers App supplies.
 */
const meta: Meta<typeof ForgotPasswordScreen> = {
  title: "Host/ForgotPasswordScreen",
  component: ForgotPasswordScreen,
};

export default meta;
type Story = StoryObj<typeof ForgotPasswordScreen>;

/** The reset-request form as the screen opens. */
export const Default: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <ForgotPasswordScreen />
      </AuthProvider>
    </I18nProvider>
  ),
};
