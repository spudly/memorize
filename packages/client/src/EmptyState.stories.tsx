import type { Meta, StoryObj } from "@storybook/react";

import { EmptyState } from "./EmptyState";

/**
 * Stories for EmptyState (#211 tranche 19) — the empty-state
 * composition: title as a subheading, optional centered hint
 * body, and an optional action as a secondary Button, in its
 * callback form (`onAction`) or its link form (`actionHref`,
 * #856). The fixtures are Memorize's real empty states: the
 * nothing-due state MemorizeReviewPage renders, and the first-run
 * state before any verse is added. Theme pinned to Quiet Dawn,
 * Memorize's brand.
 */
const meta: Meta<typeof EmptyState> = {
  title: "Views/EmptyState",
  component: EmptyState,
  globals: { theme: "light_quietDawn" },
};

export default meta;
type Story = StoryObj<typeof EmptyState>;

/** Title only: the minimal state, no body and no action. */
export const TitleOnly: Story = {
  render: () => <EmptyState title="No verses due" />,
};

/** Title and body: the nothing-due state, explaining why the list is empty. */
export const WithBody: Story = {
  render: () => (
    <EmptyState
      title="Nothing due today"
      body="You have reviewed everything that is due. New reviews appear here as verses come due."
    />
  ),
};

/** The callback action form: a secondary Button wired to `onAction`. */
export const WithCallbackAction: Story = {
  render: () => (
    <EmptyState
      title="No verses yet"
      body="Add your first verse to begin memorizing."
      actionLabel="Add a verse"
      onAction={() => {
        /* noop */
      }}
    />
  ),
};

/** The link action form (#856): the action renders as a real link via `actionHref`. */
export const WithLinkAction: Story = {
  render: () => (
    <EmptyState
      title="Nothing due today"
      body="Browse your verses while you wait for the next review."
      actionLabel="See my verses"
      actionHref="/verses"
    />
  ),
};
