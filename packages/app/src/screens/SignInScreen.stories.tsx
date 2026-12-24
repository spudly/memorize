import { useState, type FC } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SignInPage } from "@spudly/ui/pages";

// Starter story for this host's on-device Storybook (memorize
// #180): the native counterpart of the web starter story — the DS
// SignInPage behind the host's SignInScreen, rendered with the
// app's own Tamagui config (see .rnstorybook/preview.tsx).
const meta: Meta<typeof SignInPage> = {
  title: "Host/SignInPage",
  component: SignInPage,
};

export default meta;
type Story = StoryObj<typeof SignInPage>;

type InteractiveProps = {
  error?: string;
  initialLoading?: boolean;
};

const Interactive: FC<InteractiveProps> = ({ error, initialLoading = false }) => {
  const [email, setEmail] = useState("reader@example.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(initialLoading);
  return (
    <SignInPage
      email={email}
      password={password}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      loading={loading}
      error={error ?? null}
      onSubmit={() => {
        setLoading(true);
      }}
      signUpHref="emindray://signup"
      forgotPasswordHref="emindray://forgot-password"
    />
  );
};

export const Default: Story = {
  render: () => <Interactive />,
};

export const WithError: Story = {
  render: () => <Interactive error="Invalid email or password." />,
};

export const Loading: Story = {
  render: () => <Interactive initialLoading />,
};
