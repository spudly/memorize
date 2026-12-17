import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { AuthProvider } from "../auth/AuthProvider";
import { i18n } from "../locales/i18n";

import ResetPasswordScreen from "./ResetPasswordScreen";

/**
 * Stories for ResetPasswordScreen (#211 tranche 21) — the
 * new-password screen (#149 T2), a thin host over the DS
 * ResetPasswordPage: the host keeps the password state and
 * the update call, the page renders the form. The password-
 * updated confirmation only appears after a submit resolves
 * against the auth store, so the story covers the form state
 * the screen opens in — the confirmation surface is the DS
 * AuthConfirmationPage's own story territory. The screen
 * reads the auth store through AuthProvider and translates
 * through Lingui, so the story renders inside the same
 * providers App supplies.
 */
const meta: Meta<typeof ResetPasswordScreen> = {
  title: "Host/ResetPasswordScreen",
  component: ResetPasswordScreen,
};

export default meta;
type Story = StoryObj<typeof ResetPasswordScreen>;

/** The new-password form as the screen opens. */
export const Default: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <AuthProvider>
        <ResetPasswordScreen />
      </AuthProvider>
    </I18nProvider>
  ),
};
