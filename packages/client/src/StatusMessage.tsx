import { Platform } from "react-native";
import { Col, Spacer, Text } from "@spudly/ui/widgets";
import { tokens } from "@spudly/ui/tokens";

export type StatusMessageProps = {
  /**
   * The transient message to show and announce. Null/undefined (or
   * empty) renders the live region empty — the region itself stays
   * mounted either way.
   */
  message?: string | null | undefined;
};

/**
 * A transient action confirmation line (#318): "Saved", "Added to
 * your list", the recipedetail action message. Small, centered, in
 * the theme's muted ink.
 *
 * Announcement (#318, gap 1): the root is a POLITE LIVE REGION —
 * `role="status"` on web, `accessibilityLiveRegion="polite"` on
 * native — the Alert / EmptyState pattern. A live region only
 * announces changes that happen AFTER it mounts, so the root
 * renders UNCONDITIONALLY — with no message it is an empty region,
 * and consumers must render the component itself unconditionally
 * too.
 *
 * The root carries `collapsable={false}`: it has no drawing or
 * layout styles of its own (only the live-region props and, when
 * a message shows, bottom padding), so React Native's view
 * flattening could remove it from the native hierarchy —
 * empty, it could vanish entirely — and the live region would
 * not exist for TalkBack to announce through. The prop keeps
 * the node in the tree on native and is a no-op on web.
 *
 * Ink (#318, gap 2): `$textMuted`, the theme-aware muted token —
 * never a raw ramp step.
 *
 * Placement: copied from spudly/design-system
 * `src/views/shared/StatusMessage.tsx` under memorize #185
 * (DS #1137 copy-then-fix migration) into @emindray/client
 * with TabbedShellPage, the only migrated page in this host
 * that renders it (its notice row). @spudly/ui does not
 * export views from its package root (views are internal to
 * the DS; only pages and widgets are public), so the view
 * copies into the host with its consumer instead of staying
 * behind the DS export.
 *
 * Adaptation, forced by the DS public surface: the DS
 * original spreads its internal `politeLiveRegionProps`
 * constant (not a package export) onto the root. This copy
 * derives the same platform split from react-native's
 * `Platform.OS` — `role="status"` on web,
 * `accessibilityLiveRegion="polite"` on native — with no
 * Tamagui import.
 */
const politeLiveRegionProps =
  Platform.OS === "web"
    ? ({ role: "status" } as const)
    : ({ accessibilityLiveRegion: "polite" } as const);

export function StatusMessage({ message }: StatusMessageProps) {
  return (
    <Col collapsable={false} {...politeLiveRegionProps}>
      {message ? (
        <>
          <Text textAlign="center" fontSize={tokens.typography.fontSize.sm} color="$textMuted">
            {message}
          </Text>
          <Spacer y="l" />
        </>
      ) : null}
    </Col>
  );
}
