import { Suspense, type ReactNode } from "react";
import { BoxSkeleton, SkeletonPanel, TextSkeleton } from "@spudly/ui/widgets";

import { ChunkErrorBoundary } from "./ChunkErrorBoundary";

export type LazySlotProps = {
  /** The lazy content the slot renders once loaded, wrapped in the Suspense fallback and chunk-error boundary. */
  children: ReactNode;
  /**
   * Recovery action for a failed chunk, forwarded to the boundary.
   * Omit it where the boundary's own default is right (a full page
   * reload on web); a native host whose shell needs a different
   * recovery supplies its own here.
   */
  onReload?: () => void;
};

/**
 * LazySlot (#438 Part 5): the internal slot a page renders
 * host-supplied lazy content through, so the host never touches
 * the loading machinery itself. The composition is the one
 * Memorize's app shell hand-rolled before this view existed
 * (memorize#54's shell, lifted into the boundary in #411):
 *
 * - `Suspense` covers a pending chunk with a skeleton
 *   fallback (#278): a neutral content-region skeleton — a
 *   large box bone, three text lines, and a second box bone
 *   filling the slot's width. The incoming chunk's shape is
 *   unknown at this level, so the fallback mirrors no
 *   particular layout; it only holds the region at a
 *   plausible content size, marked busy, while the chunk
 *   loads.
 * - The internal `ChunkErrorBoundary` covers a REJECTED chunk: its
 *   established fallback (an error Alert, "This section failed to
 *   load.", plus the "Reload the app" recovery where a recovery
 *   action exists) renders instead of unmounting the surface.
 *
 * Callers key the slot by the surface it shows (the frame page
 * keys it by the active tab), so switching surfaces clears a
 * failure and the other surfaces stay usable — the boundary's own
 * documented contract. React caches a rejected lazy result, so
 * recovery is the boundary's reload, never a remount retry.
 *
 * Placement: copied from spudly/design-system
 * `src/views/shared/LazySlot.tsx` under memorize #185
 * (DS #1137 copy-then-fix migration) into @emindray/client
 * with TabbedShellPage, the only migrated page in this host
 * that renders it. @spudly/ui does not export views from
 * its package root (views are internal to the DS; only
 * pages and widgets are public), so the view copies into
 * the host with its consumer instead of staying behind the
 * DS export. The ChunkErrorBoundary it composes copies with
 * it as `./ChunkErrorBoundary`.
 *
 * Adaptation, forced by the DS public surface: the DS
 * original marks the skeleton fallback busy through its
 * internal `platformAccessibilityProps` helper (not a
 * package export), which translates a busy accessibility
 * state to the platform's busy marker. This copy passes the
 * busy state to SkeletonPanel directly as
 * `accessibilityState={{ busy: true }}` — the same state the
 * helper translates from.
 */
export function LazySlot({ children, onReload }: LazySlotProps) {
  return (
    <ChunkErrorBoundary {...(onReload === undefined ? null : { onReload })}>
      <Suspense
        fallback={
          <SkeletonPanel accessibilityState={{ busy: true }}>
            <BoxSkeleton height={120} />
            <TextSkeleton lines={3} />
            <BoxSkeleton height={80} />
          </SkeletonPanel>
        }
      >
        {children}
      </Suspense>
    </ChunkErrorBoundary>
  );
}
