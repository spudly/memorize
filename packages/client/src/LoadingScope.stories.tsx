import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { LoadingScope, useLoadingScope } from "./LoadingScope";

/**
 * Stories for LoadingScope (#211 tranche 22) — the internal
 * loading-state context (#278): it owns no rendered surface
 * of its own, so, following the AuthProvider stories'
 * pattern for wrapper modules, these stories render a probe
 * child that reads the scope back out through
 * useLoadingScope — the contract the module's own tests pin:
 * the caller's own loading prop OR the nearest enclosing
 * scope puts the piece into its loading state, and an
 * explicit false prop falls through to the scope. Theme
 * pinned to Quiet Dawn, Memorize's brand.
 */
const meta: Meta<typeof LoadingScope> = {
  title: "Views/LoadingScope",
  component: LoadingScope,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof LoadingScope>;

function LoadingProbe({ loadingProp }: { loadingProp?: boolean }) {
  const isLoading = useLoadingScope(loadingProp);
  return (
    <SectionCard title="Probe">
      <Text>{isLoading ? "Loading…" : "Ready"}</Text>
    </SectionCard>
  );
}

/** Inside an active scope: the probe reads the loading state from the scope alone. */
export const ActiveScope: Story = {
  render: () => (
    <LoadingScope active>
      <LoadingProbe />
    </LoadingScope>
  ),
};

/** Inside an inactive scope (the default): the probe renders its ready state. */
export const InactiveScope: Story = {
  render: () => (
    <LoadingScope>
      <LoadingProbe />
    </LoadingScope>
  ),
};

/** The caller's own loading prop puts the piece into its loading state, scope or not. */
export const LoadingProp: Story = {
  render: () => (
    <LoadingScope>
      <LoadingProbe loadingProp />
    </LoadingScope>
  ),
};
