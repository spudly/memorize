import { Button, Col, Text } from "@spudly/ui/widgets";

/**
 * EmptyState: copied from spudly/design-system
 * `src/views/shared/EmptyState.tsx` under memorize #182
 * (DS #1137 copy-then-fix migration) into @emindray/client
 * with MemorizeReviewPage, the only migrated page in this
 * host that renders it. @spudly/ui does not export views
 * from its package root (views are internal to the DS; only
 * pages and widgets are public), so the view copies into
 * the host with its consumer instead of staying behind the
 * DS export.
 *
 * Adaptations, both forced by the DS public surface:
 * - The decorative icon glyph is dropped: the DS icon
 *   registry (`iconsByName`) is internal and not exported,
 *   and the glyph is decorative by the DS's own contract
 *   (aria-hidden; the title and body carry the meaning).
 *   The `icon` prop is therefore not carried over.
 * - The `announce` live-region prop is dropped:
 *   `politeLiveRegionProps` is likewise internal to the DS,
 *   and the one consumer here (MemorizeReviewPage's
 *   nothing-due state) never set it.
 *
 * The rendered contract is otherwise the DS's: title as a
 * subheading, optional centered hint body, and an optional
 * action — link form (`actionHref`) or callback form
 * (`onAction`) — as a secondary Button.
 */
export type EmptyStateProps = {
  /** The empty state's headline, naming what is missing. */
  title: string;
  /** Optional supporting text under the title, explaining the empty state or what to do next. */
  body?: string;
  /** Text for the empty state's action button; the button renders only when `onAction` or `actionHref` is also provided. */
  actionLabel?: string;
  /** Called when the action button is pressed (e.g. to create the first item or retry); omit it to render no action. */
  onAction?: () => void;
  /**
   * Link form of the action (#856): when the action navigates, the
   * host supplies `actionHref` instead of `onAction` and the action
   * renders in Button's href form (a real link, #248). Exactly one
   * of `onAction` / `actionHref` is supplied alongside `actionLabel`.
   */
  actionHref?: string;
};

/**
 * Empty-state composition: title, optional body, optional
 * action. Used for empty lists, empty search results, and
 * "nothing due" states. The action is a callback (`onAction`)
 * for in-place recovery or a link (`actionHref`) for
 * navigation (#248, #856).
 */
export function EmptyState({ title, body, actionLabel, onAction, actionHref }: EmptyStateProps) {
  return (
    <Col center middle gap="s" p="xl">
      <Text variant="subheading">{title}</Text>
      {body ? (
        <Text variant="hint" textAlign="center">
          {body}
        </Text>
      ) : null}
      {actionLabel && actionHref ? (
        <Button variant="secondary" href={actionHref}>
          {actionLabel}
        </Button>
      ) : actionLabel && onAction ? (
        <Button variant="secondary" onPress={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </Col>
  );
}
