import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SignInPage } from "@spudly/ui";

// Starter story for this host's web Storybook (memorize #180): it
// proves the Storybook renders a page this host actually ships —
// the DS SignInPage behind the host's SignInView — with the host's
// own Tamagui config (see .storybook/preview.tsx). Migrated page
// stories (#181–#186) land beside their components the same way.
const meta: Meta<typeof SignInPage> = {
  title: "Host/SignInPage",
  component: SignInPage,
};

export default meta;
type Story = StoryObj<typeof SignInPage>;

function Interactive({ error, initialLoading = false }: { error?: string; initialLoading?: boolean }) {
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
      signUpHref="/signup"
      forgotPasswordHref="/forgot-password"
    />
  );
}

export const Default: Story = {
  render: () => <Interactive />,
};

export const WithError: Story = {
  render: () => <Interactive error="Invalid email or password." />,
};

export const Loading: Story = {
  render: () => <Interactive initialLoading />,
};
