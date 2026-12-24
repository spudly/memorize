import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { ChunkErrorBoundary } from "./ChunkErrorBoundary";

/**
 * Stories for ChunkErrorBoundary (#211 tranche 19) — the recovery
 * boundary for lazily loaded surfaces: children render unchanged
 * until a chunk load fails, when the DS error Alert ("This section
 * failed to load.") replaces them, with the "Reload the app" action
 * rendered only when a recovery action exists (here the
 * caller-supplied `onReload`; on web the default reload also
 * qualifies). Theme pinned to Quiet Dawn, Memorize's brand.
 */
const meta: Meta<typeof ChunkErrorBoundary> = {
  title: "Views/ChunkErrorBoundary",
  component: ChunkErrorBoundary,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof ChunkErrorBoundary>;

/** A surface whose chunk import rejected, as after a deploy 404s the old chunk. */
function FailedChunk(): never {
  throw new Error("Loading chunk failed");
}

/** Healthy: the protected surface renders unchanged. */
export const Healthy: Story = {
  render: () => (
    <ChunkErrorBoundary
      onReload={() => {
        /* noop */
      }}
    >
      <SectionCard title="Alma 37:37">
        <Text variant="verse">
          Counsel with the Lord in all thy doings, and he will direct thee for good.
        </Text>
      </SectionCard>
    </ChunkErrorBoundary>
  ),
};

/** Failed: the boundary catches the chunk error and renders the recovery Alert. */
export const Failed: Story = {
  render: () => (
    <ChunkErrorBoundary
      onReload={() => {
        /* noop */
      }}
    >
      <FailedChunk />
    </ChunkErrorBoundary>
  ),
};
