import { ScreenContainer, Text } from "@spudly/ui/widgets";

/**
 * MemorizeSettingsPage (#127, B4): Memorize's Settings screen
 * as a controlled @spudly/ui page component — the last of the
 * app's screens to move (Verses, Search, Review, and Drill
 * moved in the #49 rewires). The app keeps all state and
 * business logic and drives this view entirely through
 * props. Nothing here imports an app package.
 *
 * The two cards this page originally carried are both gone:
 * - The "Google Drive sync" card was removed entirely in
 *   #424: Stephen removed Drive sync from Memorize (the
 *   feature never worked; memorize#96), so the page's props
 *   carry no Drive members at all.
 * - The "Scripture source" card — the secure API-key field
 *   and its Save / Clear pair — was removed entirely in
 *   #439: Stephen ruled (memorize#101, extended to every
 *   platform 2026-11-05) that Memorize search is
 *   server-key-only, so the page renders no API key section
 *   and its props carry no API-key members at all. What
 *   remains is the screen's own heading in the shared shell;
 *   host-side key wiring/storage removal is memorize#101.
 *
 * Placement: migrated from @spudly/ui under memorize #183
 * (DS #1137 copy-then-fix migration) into this single copy
 * in @emindray/client (memorize #190 — the shared package
 * both hosts depend on). SettingsScreen (app) and
 * SettingsTab (web) both import this copy; its widget
 * imports stay on @spudly/ui. Behavior is preserved by the
 * copy; any behavior change is a separate issue.
 *
 * Dependent DS views — per-view decisions:
 * - Widgets (`ScreenContainer`, `Text`): genuinely reused
 *   by every DS page — they stay in the DS behind the
 *   @spudly/ui widget export.
 * - No other DS view is consumed by this page: it renders
 *   only its heading, so nothing else copies with it.
 *   (BoundedList and EmptyState, copied for
 *   MemorizeReviewPage under #182, are not used here.)
 *
 * Shell adaptation (mirroring memorize #189/#191): the DS
 * original wraps its content in BigFooterShell and takes
 * `footer` / `header` data props, but @spudly/ui 17.2.0
 * exports no footer shell at all — BigFooterShell and
 * BigFooter are internal to the DS (only the BigFooter data
 * types are public, for DS pages' own props). Neither host
 * ever supplied footer/header data (both compose this page
 * inside their own shells, which own the page chrome), so
 * this copy drops the shell wrapper and the footer/header
 * props and renders its content directly in
 * ScreenContainer. Restoring a DS footer inside this page
 * needs the DS to export the shell — a design-system
 * follow-up, not a host-side reimplementation.
 *
 * Which screen this is: the app's Settings tab (SettingsScreen
 * in spudly/memorize packages/app). The app chrome (its
 * "Memorize" title and the tab bar) stays app-side, like the
 * other Memorize pages; the screen's own heading ("Settings")
 * renders here, inside the same shell the other Memorize
 * pages carry (the non-scrolling ScreenContainer — the app
 * renders every tab inside one, and the page brings its own,
 * per the VerseSearchPage contract).
 *
 * No loading member. The app gates store readiness one
 * level up (App renders a full-screen spinner until the
 * store is ready), so this screen never renders a loading
 * state of its own.
 *
 * No render slot, by audit: the app screen renders no
 * app-owned content inside itself, so the contract carries
 * no callbacks at all now that the API-key actions are gone.
 *
 * De-styled for #119: the page renders no layout primitives
 * and sets no styling props.
 */

/**
 * The page's props: empty after the shell adaptation — the
 * DS original's only members were the footer/header data
 * props for the BigFooterShell this copy drops (see the
 * header). The hosts render the page with no props, and
 * the account/export/sync sections that follow it on the
 * Settings tab are host-composed siblings, not page props.
 */
export type MemorizeSettingsPageProps = Record<string, never>;

/**
 * Full-page Memorize settings view: the heading in the fixed
 * shell the app's tab screens share. Controlled — see the
 * file header for the contract and the screen inventory it
 * mirrors.
 */
export function MemorizeSettingsPage(_props: MemorizeSettingsPageProps = {}) {
  return (
    <ScreenContainer>
      <Text variant="heading">Settings</Text>
    </ScreenContainer>
  );
}
