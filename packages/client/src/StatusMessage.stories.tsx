import type { Meta, StoryObj } from "@storybook/react";

import { StatusMessage } from "./StatusMessage";

/**
 * Stories for StatusMessage (#211 tranche 23) — the transient
 * action confirmation line (#318): small, centered, muted
 * text inside a polite live region that renders
 * UNCONDITIONALLY — with no message the region stays mounted
 * but empty, so a later message is announced. The contract
 * the module's own tests pin: a message renders as the text
 * plus the large spacer; null/undefined/empty leaves the
 * region empty. Theme pinned to Quiet Dawn, Memorize's brand.
 */
const meta: Meta<typeof StatusMessage> = {
  title: "Views/StatusMessage",
  component: StatusMessage,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof StatusMessage>;

/** A transient confirmation showing in the live region. */
export const MessageShown: Story = {
  render: () => <StatusMessage message="Added to your list" />,
};

/** No message: the live region stays mounted but renders empty. */
export const NoMessage: Story = {
  render: () => <StatusMessage message={null} />,
};
