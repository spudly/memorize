import { Component, type ReactNode } from "react";
import { Platform } from "react-native";
import { Alert } from "@spudly/ui/widgets";

export type ChunkErrorBoundaryProps = {
  /**
   * The lazily loaded content the boundary protects; it renders
   * unchanged until a chunk load fails, when the error fallback
   * replaces it until the recovery action runs.
   */
  children: ReactNode;
  /**
   * Recovery action override. The default reloads the page on web
   * (see the component note) and does nothing where no page reload
   * exists; a native host that needs a recovery action supplies its
   * own here.
   */
  onReload?: () => void;
};

export type ChunkErrorBoundaryState = {
  failed: boolean;
};

/**
 * Recovery boundary for lazily loaded surfaces, lifted from
 * Memorize's app shell (memorize#54; design-system#411).
 *
 * Suspense covers a pending chunk; a *rejected* chunk import (e.g.
 * the old chunk 404s after a new deploy) propagates here instead of
 * unmounting the whole app. React caches the rejected lazy result,
 * so remounting cannot retry it — a full reload is the reliable
 * recovery, and the fallback's button performs one by default on
 * web (`window.location.reload()`, guarded the way this repo's
 * other web-only code is: the web-platform check plus a
 * window-presence check, so non-web renders never touch it).
 * Callers key this boundary by the active surface, so switching
 * surfaces clears the error state and the other surfaces stay
 * usable.
 *
 * The fallback is the design system's own error Alert ("This
 * section failed to load.") with the "Reload the app" button
 * rendered inside it as an Alert action (content-width, not a
 * full-width sibling under the Alert), only when a recovery action
 * exists (the web default reload or a caller-supplied `onReload`).
 * The button's label is its accessible name; the Alert announces
 * itself with the error live region.
 *
 * Placement: copied from spudly/design-system
 * `src/views/shared/ChunkErrorBoundary.tsx` under memorize
 * #185 (DS #1137 copy-then-fix migration) into
 * @emindray/client with TabbedShellPage's LazySlot, its only
 * consumer in this host. @spudly/ui does not export views
 * from its package root (views are internal to the DS; only
 * pages and widgets are public), so the boundary copies into
 * the host with its consumer instead of staying behind the
 * DS export.
 *
 * Adaptation, forced by the DS public surface: the DS
 * original reads the web-platform flag from its internal
 * widgets/platform bridge (a re-export of Tamagui's `isWeb`,
 * not a package export). This copy derives the same flag
 * from react-native's `Platform.OS` — "web" under
 * react-native-web, the host's web runtime — which is the
 * same platform distinction with no Tamagui import. The
 * default reload reads `window` through globalThis for the
 * same reason: this package's typecheck program carries no
 * DOM lib, so the bare name does not resolve here.
 */
const isWeb = Platform.OS === "web";

/**
 * The web window, read through globalThis: this package's
 * typecheck program carries no DOM lib (its types are node +
 * jest), so the bare `window` name does not resolve here. The
 * shape is the one member the boundary uses — the reload the
 * default recovery performs.
 */
function webWindow(): { location: { reload: () => void } } | undefined {
  return (globalThis as { window?: { location: { reload: () => void } } }).window;
}

// eslint-disable-next-line no-restricted-syntax -- React error boundaries must be class components: getDerivedStateFromError/componentDidCatch exist only on classes, so the plain-function rule cannot apply here
export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ChunkErrorBoundaryState {
    return { failed: true };
  }

  handleReload = (): void => {
    if (this.props.onReload) {
      this.props.onReload();
      return;
    }
    if (isWeb && webWindow() !== undefined) {
      webWindow()?.location.reload();
    }
  };

  /**
   * Whether pressing "Reload the app" would do anything: a
   * caller-supplied recovery action, or the web default reload.
   * Where neither exists (native with no `onReload`), the button
   * is not rendered at all — a control that does nothing when
   * pressed is worse than no control.
   */
  get canReload(): boolean {
    return this.props.onReload !== undefined || (isWeb && webWindow() !== undefined);
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <Alert
          severity="error"
          {...(this.canReload
            ? { actions: [{ label: "Reload the app", onPress: this.handleReload }] }
            : {})}
        >
          This section failed to load.
        </Alert>
      );
    }
    return this.props.children;
  }
}
