import type { Meta, StoryObj } from "@storybook/react";
import { SectionCard, Text } from "@spudly/ui/widgets";

import { LazySlot } from "./LazySlot";

/**
 * Stories for LazySlot (#211 tranche 22) — the internal slot
 * a page renders host-supplied lazy content through (#438
 * Part 5): the composition is a Suspense skeleton fallback
 * (a neutral content-region skeleton, marked busy) around
 * the loaded content, with the internal ChunkErrorBoundary
 * covering a rejected chunk — its error Alert ("This section
 * failed to load.") plus the caller's reload recovery —
 * instead of unmounting the surface. Theme pinned to Quiet
 * Dawn, Memorize's brand.
 */
const meta: Meta<typeof LazySlot> = {
  title: "Views/LazySlot",
  component: LazySlot,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof LazySlot>;

const noop = () => {
  /* noop */
};

/** A surface whose chunk import rejected, as after a deploy 404s the old chunk. */
function FailedChunk(): never {
  throw new Error("Loading chunk failed");
}

/** A surface that suspends the way a pending lazy chunk does. */
function PendingChunk(): never {
  // eslint-disable-next-line @typescript-eslint/only-throw-error -- throwing a promise is the React Suspense protocol this fixture simulates
  throw new Promise(() => {
    /* noop */
  });
}

/** Loaded: the host-supplied content renders unchanged through the slot. */
export const Loaded: Story = {
  render: () => (
    <LazySlot onReload={noop}>
      <SectionCard title="Practice Passage 1">
        <Text variant="verse">
          The old lighthouse keeper climbed the spiral stairs each evening.
        </Text>
      </SectionCard>
    </LazySlot>
  ),
};

/** Pending: the slot holds the region with the busy skeleton fallback while the chunk loads. */
export const Pending: Story = {
  render: () => (
    <LazySlot onReload={noop}>
      <PendingChunk />
    </LazySlot>
  ),
};

/** Failed: the boundary catches the chunk error and renders the recovery Alert. */
export const Failed: Story = {
  render: () => (
    <LazySlot onReload={noop}>
      <FailedChunk />
    </LazySlot>
  ),
};
