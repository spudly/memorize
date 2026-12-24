import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { AuthProvider, useAuth, useAuthStore } from "./AuthProvider";

/**
 * Stories for AuthProvider (#211 tranche 23) — the wrapper
 * module (#149 T2) that provides the app-wide auth store: it
 * owns no rendered surface of its own, so, following the
 * LoadingScope stories' probe pattern, these stories render
 * a probe child that reads the auth state back through
 * useAuth / useAuthStore — the contract the module's own
 * tests pin. The provider carries the singleton authStore
 * from ../lib/auth; in Storybook no Supabase env is
 * configured, so the store's deterministic fixture state is
 * signed out and settled (session null, not loading).
 */
const meta: Meta<typeof AuthProvider> = {
  title: "Host/AuthProvider",
  component: AuthProvider,
};

export default meta;
type Story = StoryObj<typeof AuthProvider>;

function AuthProbe() {
  const state = useAuth();
  const store = useAuthStore();
  return (
    <SectionCard title="Probe">
      <Text>{state.session ? "Signed in" : "Signed out"}</Text>
      <Text>{state.isLoading ? "Restoring session…" : "Settled"}</Text>
      <Text>{typeof store.signIn === "function" ? "Store provided" : "No store"}</Text>
    </SectionCard>
  );
}

/** Inside the provider: the probe reads the unconfigured store's signed-out, settled state. */
export const SignedOut: Story = {
  render: () => (
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>
  ),
};
