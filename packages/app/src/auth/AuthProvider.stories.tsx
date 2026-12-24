import type { Meta, StoryObj } from "@storybook/react";
import { Text } from "@spudly/ui/widgets";

import { AuthProvider, useAuth } from "./AuthProvider";

/**
 * Stories for AuthProvider (#211 tranche 20) — the provider owns
 * no rendered surface of its own: it hands the app-wide auth
 * store to its subtree through context, so, following the
 * ChunkErrorBoundary stories' pattern for wrapper components,
 * these stories render a probe child that reads the context
 * back out through useAuth. In an unconfigured build (no
 * Supabase env, as in Storybook) the store runs permanently
 * signed out — the app behaves exactly as it did before #149
 * T2 — so the probe's settled state is deterministic: no
 * session, restore finished.
 */
const meta: Meta<typeof AuthProvider> = {
  title: "Host/AuthProvider",
  component: AuthProvider,
};

export default meta;
type Story = StoryObj<typeof AuthProvider>;

function AuthStateProbe() {
  const { session, isLoading } = useAuth();
  if (isLoading) {
    return <Text>Restoring session…</Text>;
  }
  return <Text>{session ? `Signed in as ${session.user.email ?? "unknown"}` : "Signed out"}</Text>;
}

/** The provider's subtree reads the settled signed-out state through useAuth. */
export const SignedOut: Story = {
  render: () => (
    <AuthProvider>
      <AuthStateProbe />
    </AuthProvider>
  ),
};

/** Children render unchanged inside the provider. */
export const RendersChildren: Story = {
  render: () => (
    <AuthProvider>
      <Text>The app subtree renders inside the provider.</Text>
    </AuthProvider>
  ),
};
