import type { ReactNode } from "react";
import { AppTopBar, Button, Row, ScreenContainer, Tabs } from "@spudly/ui/widgets";

import { ConsentBannerView, type ConsentBannerViewProps } from "./ConsentBannerView";
import { InstallBannerView, type InstallBannerViewProps } from "./InstallBannerView";
import { LazySlot } from "./LazySlot";
import { StatusMessage } from "./StatusMessage";
import { navItemIconFor, type NavItemType } from "./tabIconsById";

/**
 * TabbedShellPage (#438 Part 5): the tabbed app shell as a
 * design-system frame page — the chrome Memorize's web and native
 * hosts each hand-rolled from raw Tamagui primitives after #96
 * (flagged as DS #437: at the pages-only surface a host's own
 * shell — heading + tab bar + lazy content region — had no DS
 * component). The frame owns the shell's design; the host owns
 * the content and the state, per the ownership model (DS owns
 * chrome: header/nav, outer layout; the app owns content).
 *
 * The composition mirrors the real Memorize shell it replaces:
 * the app title (the host's `title`, rendered through the shared
 * AppTopBar view as its brand — #437 aligned this frame's header
 * onto the same top-bar composition the routed shell
 * (AppShellPage) renders, so the two shells are one chrome), the
 * tab bar, and the active surface below it, stacked in a
 * non-scrolling ScreenContainer — the tab surfaces own their own
 * scroll, exactly as they do in the host shell today (a scrolling
 * shell around a self-scrolling surface is the nested-shell
 * failure behind #188). There is no footer and no other chrome:
 * the existing shell has none, and none is invented.
 *
 * Tabs are DATA (memorize#100's contract): per tab an `id`, a
 * `label`, and the tab's `content`, the surface the host renders
 * when the tab is active. Hosts never select icons (#880): the
 * page owns icon selection — in the button form it maps the
 * tab's nav-item `type` (#1079; the legacy fallback is its
 * semantic `id`) to a glyph from its own icon set and renders
 * it left of the label; a tab with neither renders with no icon.
 * Navigation follows Stephen's rule, in the Tabs widget's two
 * shipped forms:
 *
 * - Button form (the default; Memorize's shell): tabs switch
 *   in-page content, so they are buttons — the host holds the
 *   active tab and answers `onTabSelect`. A tab's DS-chosen icon
 *   rides this form only, mirroring Button (its href form omits
 *   the icon slot).
 * - Link form (`variant="link"`): each tab carries an `href` and
 *   navigates, so the tabs are links; the host derives
 *   `activeTabId` from its route and renders the current page as
 *   `children`. Link tabs take no content and no icon.
 *
 * Lazy content (Stephen's ChunkErrorBoundary ruling on #438):
 * hosts define lazy components and pass them INTO the page as tab
 * content (or as link-form children); the page renders the active
 * surface through the internal LazySlot view — Suspense with the
 * DS loading state plus the internal ChunkErrorBoundary's
 * failed-to-load/reload fallback — so the host never imports the
 * boundary. The slot is KEYED by the active surface (the
 * boundary's documented contract: switching surfaces clears a
 * failure), which preserves the keyed remount Memorize's shell
 * wired by hand (`key={drillingId ? "drill" : tab}`): the key is
 * the active tab's id, or "override" while an override surface
 * shows; a host that needs finer keys (per-entity surfaces)
 * passes `contentKey`.
 *
 * The drill case (Memorize's canonical `/drill/:id` and
 * `memorize://drill/<id>` destinations, DS #425): while a drill
 * is open, NO tab is selected and the drill surface replaces the
 * tab content. The button form models that directly — the host
 * passes the drill surface as `children` (the override) with
 * `activeTabId: null`; selecting a tab is the host's cue to close
 * the drill (its `onTabSelect` handler owns that state, as
 * today). Deep-link parsing and drill state stay app-side; only
 * the chrome moved.
 *
 * Banners (#879): like AppShellPage, this shell renders the
 * analytics consent banner and the mobile-app install banner
 * itself — the host passes each banner's state as DATA
 * (`consentBanner` / `installBanner`, the banner views' own
 * prop shapes): presence is visibility, copy and labels cross
 * as data (the views' label props fall back to the voice
 * defaults), and accept / decline / dismiss are bare
 * callbacks. The consent record, analytics wiring, and
 * install dismissal state stay host-side; the views are NOT
 * exported for hosts to mount. The banners render after the
 * content slot, exactly where hosts mount their local banners
 * today (each view pins itself to its screen edge: install to
 * the top, consent to the bottom), so there is no visual
 * change. Omit a prop (or pass null) and that banner does not
 * render.
 *
 * (#438's final major removed the `ChunkErrorBoundary` root
 * export once both apps rendered through pages that slot
 * content this way; the boundary is internal now.)
 *
 * Placement: page components live in src/pages and are exported
 * from the package root (#298) — pages are the package's only
 * exports. The tab data types surface through the pages barrel
 * like every page's prop types. No icon name or component is a
 * package export, and none crosses the tab data either (#880) —
 * the tab's `id` is its only identity, and the page picks its
 * glyph.
 *
 * Placement: migrated from @spudly/ui under memorize #185
 * (DS #1137 copy-then-fix migration) into this single copy
 * in @emindray/client (memorize #190 — the shared package
 * both hosts depend on). Both hosts' App shells (app and
 * web) import this copy; its widget imports stay on
 * @spudly/ui. Behavior is preserved by the copy; any
 * behavior change is a separate issue.
 *
 * Dependent DS views — per-view decisions:
 * - Widgets (`AppTopBar`, `Button`, `Row`, `ScreenContainer`,
 *   `Tabs`): genuinely reused by every DS page — they stay
 *   in the DS behind the @spudly/ui widget export.
 * - `tabIconsById` (`src/views/shared/`): a view-internal
 *   helper, not exported from @spudly/ui; consumed only by
 *   this page in this host, so it copies with the page as
 *   `./tabIconsById`. Its glyph names are carried as the
 *   literal `NavItemIconName` union instead of the DS's
 *   internal icon-registry type (see that file's header).
 * - `LazySlot` (`src/views/shared/`): a view, internal to
 *   the DS and not root-exported; consumed only by this
 *   page in this host, so it copies with the page as
 *   `./LazySlot`, together with the `ChunkErrorBoundary`
 *   it composes (`./ChunkErrorBoundary`). Internal-helper
 *   adaptations are documented in those files' headers.
 * - `StatusMessage` (`src/views/shared/`): a view, internal
 *   to the DS; rendered only by this page's notice row in
 *   this host, so it copies with the page as
 *   `./StatusMessage` (its internal live-region helper is
 *   re-derived from react-native's Platform — see its
 *   header).
 * - `ConsentBannerView` / `InstallBannerView`
 *   (`src/views/shared/`): views, internal to the DS and
 *   NOT exported for hosts to mount (per the banner note
 *   above); rendered only by this page in this host, so
 *   they copy with the page as `./ConsentBannerView` and
 *   `./InstallBannerView`. Their widgets and the voice hook
 *   stay on @spudly/ui.
 * - `BigFooterShell`, `BigFooterData` (`src/widgets/content/BigFooter.tsx`):
 *   shell — dropped; see the shell adaptation below.
 *
 * Shell adaptation (mirroring memorize #189/#191/#192/#193):
 * the DS original wraps its content in BigFooterShell and
 * takes a `footer` data prop, but @spudly/ui 17.2.0 exports
 * no footer shell at all — BigFooterShell and BigFooter are
 * internal to the DS (only the BigFooter data types are
 * public, for DS pages' own props). Neither host ever
 * supplied footer data (the DS header above records the
 * same: "Omitted — as Memorize's shell runs today — no
 * footer band renders"), so this copy drops the shell
 * wrapper and the footer prop and renders its content
 * directly in ScreenContainer — the same adaptation the
 * previous migrations took. Restoring a DS footer inside
 * this page needs the DS to export the shell — a
 * design-system follow-up, not a host-side reimplementation.
 */

/**
 * Tab icons (#880/#1079): the page — not the host — selects
 * them, from the one shared nav-item map
 * (`views/shared/tabIconsById`) every DS nav surface
 * consumes, keyed by the tab's explicit `type` with the #880
 * id lookup as fallback, so this shell, the AppShellPage
 * bottom tab bar, and the web top-bar nav cannot drift.
 */

/** The nav-item type a TabbedShellPage tab renders its DS icon for (#1079): the shared nav-item enum. */
export type TabbedShellPageTabType = NavItemType;

export type TabbedShellPageTab = {
  /** The tab's identity — the value `activeTabId` names and `onTabSelect` reports. It is NOT the icon contract: pass `type` for the icon. */
  id: string;
  /**
   * The tab's nav-item type (#1079): the semantic section it
   * leads to. The DS renders its own web icon for the type.
   * Omit it and the page falls back to the legacy #880 lookup
   * of `id` against the same enum; a tab with neither renders
   * label-only (e.g. Memorize's verses / search / review tabs).
   */
  type?: TabbedShellPageTabType;
  /** The tab's visible label — also its accessible name. */
  label: string;
  /**
   * The tab's surface: the host's content for this tab (a page,
   * or a lazy component the host defined), rendered through the
   * internal LazySlot while this tab is active.
   */
  content: ReactNode;
};

export type TabbedShellPageLinkTab = {
  /** The tab's identity — the value `activeTabId` names for the current page. */
  id: string;
  /** The tab's visible label — also its accessible name. */
  label: string;
  /**
   * The tab's destination (#248's navigation rule: the tab
   * navigates, so it is a link): forwarded verbatim to the
   * platform link path — on native that requires a scheme-bearing
   * URL an installed app can open (see LinkTabItem's contract).
   */
  href: string;
};

/** The consent banner as data (#879): the ConsentBannerView prop shape, aliased per the page-prop rule. */
export type TabbedShellPageConsentBanner = ConsentBannerViewProps;

/** The install banner as data (#879): the InstallBannerView prop shape, aliased per the page-prop rule. */
export type TabbedShellPageInstallBanner = InstallBannerViewProps;

type TabbedShellPageBaseProps = {
  /** The app title at the shell's head — the host's app name (e.g. "Memorize"). */
  title: string;
  /**
   * An optional non-blocking notice (#765), as data: a message
   * plus an optional recovery action ({ label, onPress } — a
   * callback, never an href, per #248). When present it renders
   * between the top bar / tab bar and the content slot via
   * the banner Row / StatusMessage (the polite live region announces
   * it); the tab content stays mounted underneath. When absent,
   * no notice renders and the shell is unchanged.
   */
  notice?: { message: string; action?: { label: string; onPress: () => void } };
  /**
   * The analytics consent banner as data (#879): when present,
   * the shell renders ConsentBannerView itself (bottom-pinned)
   * after the content slot. Copy crosses as data; the accept /
   * decline labels default to the voice object's
   * consentBannerView labels when omitted. The consent state
   * and its side effects stay host-side — only the accept /
   * decline intents cross. Omit (or pass null) while consent
   * is not outstanding and no banner renders.
   */
  consentBanner?: TabbedShellPageConsentBanner | null;
  /**
   * The mobile-app install banner as data (#879): when
   * present, the shell renders InstallBannerView itself
   * (top-pinned) after the content slot. The message and the
   * app-store links cross as data (hrefs, per #248); dismissal
   * is a bare callback and the dismissal state stays
   * host-side. Omit (or pass null) once dismissed and no
   * banner renders.
   */
  installBanner?: TabbedShellPageInstallBanner | null;
  /** The tab list's accessible name (Memorize's shell: "Memorize sections"). */
  tabsLabel?: string;
  /**
   * The active tab's id, or null when no tab is selected — the
   * drill case: an override surface (button-form `children`) is
   * showing instead of a tab's content.
   */
  activeTabId: string | null;
  /**
   * Recovery action for a failed lazy chunk, forwarded to the
   * internal boundary. Omit it where the boundary's default (a
   * full page reload on web) is right.
   */
  onReload?: () => void;
  /**
   * The lazy slot's remount key. Defaults to the active surface's
   * own key (the active tab's id, or "override" while an override
   * surface shows); pass it when surfaces need finer keys.
   */
  contentKey?: string;
};

export type TabbedShellPageProps = TabbedShellPageBaseProps &
  (
    | {
        /**
         * Button form (the default): the tabs switch in-page
         * content — buttons with a selection callback, per the
         * navigation rule.
         */
        variant?: "button";
        /** The tabs to render in the tab bar, in array
         * order; each carries its id, label, and content. */
        tabs: TabbedShellPageTab[];
        /** Called with a tab's id when the user selects it;
         * the host stores it and passes it back as
         * `activeTabId`. */
        onTabSelect: (tabId: string) => void;
        /**
         * The override surface (the drill case): when provided it
         * replaces the active tab's content, rendered through the
         * lazy slot like tab content. Omit it to show the active
         * tab's content.
         */
        children?: ReactNode;
      }
    | {
        /**
         * Link form: the tabs navigate to other pages — links with
         * hrefs, per the navigation rule. There is no selection
         * callback, because navigation itself is the activation.
         */
        variant: "link";
        /** The tabs to render in the tab bar, in array
         * order; each carries its label and the href it
         * navigates to. */
        tabs: TabbedShellPageLinkTab[];
        /** Never supplied in the link form: navigation itself
         * is the activation, so there is no selection
         * callback (see the variant comment above). */
        onTabSelect?: never;
        /** The current page's surface, rendered through the lazy slot. */
        children: ReactNode;
      }
  );

/**
 * The tabbed app shell: app title, tab bar, and the active
 * surface slotted through the internal lazy boundary. Controlled —
 * see the file header for the contract and the ownership split.
 */
export function TabbedShellPage(props: TabbedShellPageProps) {
  const { title, tabsLabel, activeTabId, onReload, contentKey, notice, consentBanner, installBanner } =
    props;

  let tabBar: ReactNode;
  let content: ReactNode;
  let surfaceKey: string;
  if (props.variant === "link") {
    tabBar = (
      <Tabs
        variant="link"
        tabs={props.tabs.map((tab) => ({ value: tab.id, label: tab.label, href: tab.href }))}
        value={activeTabId ?? ""}
        {...(tabsLabel === undefined ? null : { label: tabsLabel })}
      />
    );
    content = props.children;
    surfaceKey = activeTabId ?? "override";
  } else {
    tabBar = (
      <Tabs
        tabs={props.tabs.map((tab) => {
          const icon = navItemIconFor(tab);
          return {
            value: tab.id,
            label: tab.label,
            ...(icon === undefined ? null : { icon }),
          };
        })}
        value={activeTabId ?? ""}
        onValueChange={props.onTabSelect}
        {...(tabsLabel === undefined ? null : { label: tabsLabel })}
      />
    );
    const override = props.children;
    const activeTab = props.tabs.find((tab) => tab.id === activeTabId);
    content = override === undefined ? activeTab?.content : override;
    surfaceKey = override === undefined ? (activeTabId ?? "override") : "override";
  }

  return (
    <ScreenContainer>
      {installBanner ? <InstallBannerView {...installBanner} pinning="flow" /> : null}
      <AppTopBar brand={{ label: title }} />
      {tabBar}
      {notice ? (
        <Row middle between gap="l">
          <StatusMessage message={notice.message} />
          {notice.action ? (
            <Button onPress={notice.action.onPress}>{notice.action.label}</Button>
          ) : null}
        </Row>
      ) : null}
      {content === undefined ? null : (
        <LazySlot
          key={contentKey ?? surfaceKey}
          {...(onReload === undefined ? null : { onReload })}
        >
          {content}
        </LazySlot>
      )}
      {consentBanner ? <ConsentBannerView {...consentBanner} /> : null}
    </ScreenContainer>
  );
}
