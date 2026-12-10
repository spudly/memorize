import { createContext, use, type ReactNode } from "react";

/**
 * Internal loading-state context (#278): the mechanism composites
 * use to tell their OWN sub-parts that the composite is loading,
 * without prop-drilling the flag through every internal layer.
 *
 * The PUBLIC contract stays the explicit `loading` prop on the
 * composite itself — LoadingScope is deliberately not exported
 * from the package barrel and app code never touches it. A
 * composite wraps its internals in <LoadingScope active={loading}>;
 * internal pieces read useLoadingScope() to swap content for
 * skeletons. Standalone primitives (BoxSkeleton and friends) take
 * no loading prop at all: rendering one IS the loading state.
 *
 * Placement: copied from spudly/design-system
 * `src/contexts/LoadingScope.tsx` under memorize #184
 * (DS #1137 copy-then-fix migration) into @emindray/client
 * with MyVersesPage, the only migrated page in this host
 * that renders it. @spudly/ui does not export LoadingScope
 * from its package root (contexts are internal to the DS;
 * only pages and widgets are public), so the context copies
 * into the host with its consumer instead of staying behind
 * the DS export. Behavior is preserved by the copy.
 */

const LoadingScopeContext = createContext(false);
LoadingScopeContext.displayName = "LoadingScopeContext";

export type LoadingScopeProps = {
  /** Whether the enclosing composite is in its loading state. */
  active?: boolean;
  /**
   * The composite's internal pieces. They render inside the provider
   * and pick up the loading state through useLoadingScope() — swap
   * content for skeletons there instead of receiving a loading flag
   * drilled through every internal layer as a prop.
   */
  children?: ReactNode;
};

export function LoadingScope({ active = false, children }: LoadingScopeProps) {
  return <LoadingScopeContext value={active}>{children}</LoadingScopeContext>;
}

/**
 * Whether this piece is loading: the caller's own `loading` prop
 * (passed as the override) OR the nearest enclosing composite's
 * scope — either one puts the piece into its loading state, so
 * callers write `useLoadingScope(loading)` instead of repeating
 * the `loading || scopedLoading` combination at every call site
 * (Stephen on #551).
 *
 * @public — copied LoadingScope contract (#184), retained for host composites that read the scope; knip must not prune it.
 */
export function useLoadingScope(loadingProp?: boolean): boolean {
  const scopedLoading = use(LoadingScopeContext);
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- boolean scope: an explicit false prop must fall through to the context value; ?? would keep false.
  return loadingProp || scopedLoading;
}
