import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { i18n } from "../locales/i18n";

import ResetPasswordView from "./ResetPasswordView";

/**
 * Stories for ResetPasswordView (#211 tranche 24) — the
 * new-password view (#149 T2): a thin host over the DS
 * ResetPasswordPage, reached from the reset email's link
 * once the recovery session is restored. Its deterministic
 * state in Storybook's unconfigured build is the initial
 * form: an empty password, no loading and no error — the
 * confirmation state is reached only by submitting, so it
 * is not a story. The view reads copy through Lingui, so
 * it renders inside the same I18nProvider App mounts.
 */
const meta: Meta<typeof ResetPasswordView> = {
  title: "Host/ResetPasswordView",
  component: ResetPasswordView,
};

export default meta;
type Story = StoryObj<typeof ResetPasswordView>;

/** The initial form: empty password, settled, ready for a new password. */
export const InitialForm: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <ResetPasswordView />
    </I18nProvider>
  ),
};
