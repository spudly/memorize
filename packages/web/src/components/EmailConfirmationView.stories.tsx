import type { Meta, StoryObj } from "@storybook/react";

import EmailConfirmationView from "./EmailConfirmationView";

/**
 * Stories for EmailConfirmationView (#211 tranche 23) — the
 * web auth flows' shared confirmation surface (#149 T2): a
 * thin host over the DS AuthConfirmationPage, with all four
 * props (title, body, back label, back href) crossing
 * unchanged — the contract the view's own tests pin. Its
 * deterministic states are the two flows that continue
 * from the user's inbox: the password-reset request and
 * the sign-up confirmation, with the flows' own copy as
 * the view's tests use it.
 */
const meta: Meta<typeof EmailConfirmationView> = {
  title: "Host/EmailConfirmationView",
  component: EmailConfirmationView,
};

export default meta;
type Story = StoryObj<typeof EmailConfirmationView>;

/** After a password-reset request: the check-your-email confirmation back to sign-in. */
export const PasswordResetRequested: Story = {
  render: () => (
    <EmailConfirmationView
      title="Check your email"
      body="We emailed you a password reset link."
      backLabel="Back to sign in"
      backHref="/sign-in"
    />
  ),
};

/** After sign-up: the confirm-your-account confirmation back to sign-up. */
export const SignUpConfirmation: Story = {
  render: () => (
    <EmailConfirmationView
      title="Confirm your account"
      body="Open the link we sent to finish signing up."
      backLabel="Back"
      backHref="/sign-up"
    />
  ),
};
