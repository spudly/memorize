import type { Meta, StoryObj } from "@storybook/react";
import { I18nProvider } from "@lingui/react";

import { i18n } from "../locales/i18n";

import SignUpView from "./SignUpView";

/**
 * Stories for SignUpView (#211 tranche 25) — the
 * create-account view (#149 T2): a thin host over the DS
 * SignUpPage. Its deterministic state in Storybook's
 * unconfigured build is the initial form: the auth store
 * is signed out and settled, so the page renders with
 * empty fields, no loading and no error — the same state
 * the view's own tests pin. The check-your-email
 * confirmation is reached only by submitting with no
 * session returned, so it is not a story. The view reads
 * copy through Lingui, so it renders inside the same
 * I18nProvider App mounts.
 */
const meta: Meta<typeof SignUpView> = {
  title: "Host/SignUpView",
  component: SignUpView,
};

export default meta;
type Story = StoryObj<typeof SignUpView>;

/** The initial form: empty name, email and password, settled, with the sign-in href. */
export const InitialForm: Story = {
  render: () => (
    <I18nProvider i18n={i18n}>
      <SignUpView />
    </I18nProvider>
  ),
};
