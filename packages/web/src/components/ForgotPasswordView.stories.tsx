import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { i18n } from "../locales/i18n";

import ForgotPasswordView from "./ForgotPasswordView";

/**
 * Stories for ForgotPasswordView (#211 tranche 24) — the
 * password-reset request view (#149 T2): a thin host over
 * the DS ForgotPasswordPage. Its deterministic state in
 * Storybook's unconfigured build is the initial form: the
 * auth store is signed out and settled, so the page renders
 * with an empty email, no loading and no error — the same
 * state the view's own tests pin. The confirmation state
 * is reached only by submitting, so it is not a story. The
 * view reads copy through Lingui, so it renders inside the
 * same I18nProvider App mounts.
 */
const meta: Meta<typeof ForgotPasswordView> = {
  title: "Host/ForgotPasswordView",
  component: ForgotPasswordView,
};

export default meta;
type Story = StoryObj<typeof ForgotPasswordView>;

/** The initial form: empty email, settled, with the sign-in href. */
export const InitialForm: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <ForgotPasswordView />
    </I18nProvider>
  ),
};
