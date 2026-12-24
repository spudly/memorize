import type { ReactNode } from "react";
import { BigFooterShell, type BigFooterData } from "@spudly/ui/pages";
import {
  AppTopBar,
  Button,
  ContextualTopBar,
  Row,
  ScreenContainer,
  type AppTopBarAction,
  type AppTopBarContextualHeader,
  type AppTopBarNavItem,
  type AppTopBarNavItemKind,
  type AppTopBarSearch,
} from "@spudly/ui/widgets";
import {
  FeedbackBubbleView,
  TabBarView,
  type FeedbackBubbleViewProps,
  type TabBarViewPresentation,
  type TabBarViewProps,
  type TabBarViewTabType,
} from "@spudly/ui/views";
import type { BrandMarkName } from "@spudly/ui/icons";

import { ConsentBannerView, type ConsentBannerViewProps } from "./ConsentBannerView";
import { InstallBannerView, type InstallBannerViewProps } from "./InstallBannerView";
import { LazySlot } from "./LazySlot";
import { StatusMessage } from "./StatusMessage";

/**
 * The absorbed shell frame (#274): the DS AppShellPage
 * (design-system #437), copied from @spudly/ui 18.0.0 under
 * the DS #1137 copy-then-fix migration pattern, ahead of the
 * @spudly/ui ^19 bump (#273) — v19 removes AppShellPage and
 * its types from the DS (#1162: the page has migrated to its
 * hosts; the single live Eciperay copy is in @eciperay/client),
 * so Emindray's copy now lives here outright, with no
 * @spudly/ui import of the removed exports. Behavior is
 * preserved by the copy; any behavior change is a separate
 * issue.
 *
 * The frame owns the shell's design; the host owns the content
 * and the routing, per the ownership model (DS owns chrome:
 * header/nav, outer layout; the app owns content):
 *
 * - Brand: `{ label, href }` — the wordmark, rendered as a
 *   BrandLink home (the wordmark always navigates home, a
 *   canonical destination, so it is always a real link —
 *   Stephen's link-naming rule).
 * - Nav items as DATA: `{ id, label, href, kind? }[]` plus
 *   `activeItemId` — every nav item navigates, so every item is
 *   a link with an href (#248's navigation rule); the active
 *   item (the host derives it from its route) carries the
 *   primary-filled treatment. Hosts never select icons (#880):
 *   an item's optional semantic `kind` names the section it
 *   leads to and the top bar picks the glyph.
 * - Header actions (optional): caller-supplied data for the
 *   top-bar's right side (e.g. Sign in / account), following
 *   the same href-vs-callback split — an `href` action
 *   navigates (link form), an `onPress` action acts in place
 *   (button form).
 * - Header search (optional, #542): caller-supplied data —
 *   the field's accessible name, placeholder, and controlled
 *   value plus change/submit callbacks — rendered by the top
 *   bar as the DS SearchField inside a search landmark.
 *   (Emindray passes none: Search stays a section, above.)
 * - Content: the host's current page as `children`, rendered
 *   through the internal LazySlot exactly as TabbedShellPage
 *   slots its surfaces — Suspense with the DS loading state
 *   plus the internal ChunkErrorBoundary's fallback — so hosts
 *   pass lazy pages in and never import the boundary
 *   (Stephen's ChunkErrorBoundary ruling on #438). The slot is
 *   keyed by the active nav item by default (switching routes
 *   clears a failure, the boundary's keyed-remount contract);
 *   a host that needs finer keys passes `contentKey`.
 * - Footer: optional `BigFooterData` — when supplied, the
 *   frame renders the one BigFooter through the standard
 *   shell; no second footer type is introduced.
 * - Banners (#879): the analytics consent banner and the
 *   mobile-app install banner render from this shell — the
 *   host passes each banner's state as DATA (`consentBanner` /
 *   `installBanner`, the banner views' own prop shapes):
 *   presence is visibility, the copy and labels cross as data
 *   (the views' label props fall back to the voice defaults),
 *   and accept / decline / dismiss are bare callbacks. The
 *   consent record, the analytics wiring, and the install
 *   dismissal state stay host-side; the views are NOT exported
 *   for hosts to mount — the shell renders them internally,
 *   after the content slot, exactly where hosts mount their
 *   local banners today (each view pins itself to its screen
 *   edge: install to the top, consent to the bottom), so there
 *   is no visual change. Omit a prop (or pass null) and that
 *   banner does not render.
 * - Feedback bubble (#1046): the floating feedback bubble and
 *   its panel render from this shell the same way — the host
 *   passes the bubble's state as DATA plus its feedback form
 *   as the slot (`feedbackBubble`: the bubble view's own prop
 *   shape, whose `children` is the host's form). The gating
 *   (shortcut enabled, consent, analytics key) and the open
 *   state stay host-side; the view is NOT exported for hosts
 *   to mount — the shell renders it internally, after the
 *   content slot. Omit the prop (or pass null) and no bubble
 *   renders. (Emindray passes none today, as before.)
 * - Tab bar (#933, #1181): the bottom tab bar as data — when
 *   present, the shell renders TabBarView itself after the
 *   content slot. Immersive presentation: pass
 *   `presentation: "immersive"` together with
 *   `activeTabId: null` and `immersiveContent` (the override
 *   surface) and the shell renders the immersive content
 *   through the lazy slot INSTEAD of `children`, with the
 *   tab bar suppressed — the full-screen deep flow
 *   (memorization drill), generalized from TabbedShellPage's
 *   override. An immersive presentation without an override
 *   surface, or with a tab still selected, is not immersive —
 *   the standard presentation renders.
 *
 * No styling props, no domain concepts: nav labels, hrefs, and
 * actions are caller data; nothing Eciperay- or
 * Emindray-specific is baked into the frame. The content column
 * is the shell container's own — pages own their inner columns,
 * as they do inside TabbedShellPage.
 *
 * Dependent DS pieces — per-piece decisions:
 * - Widgets and surviving views (`AppTopBar`,
 *   `ContextualTopBar`, `BigFooterShell`, `Button`, `Row`,
 *   `ScreenContainer`, `TabBarView`, `FeedbackBubbleView`):
 *   genuinely reused across the DS surface and still exported
 *   from @spudly/ui in v19 — they stay on @spudly/ui. Only
 *   AppShellPage and its alias types were removed.
 * - `LazySlot` (`src/views/shared/`): a view, internal to
 *   the DS; consumed by this frame in this host, so it uses
 *   the copy that already lives here as `./LazySlot`
 *   (with TabbedShellPage, #185), together with the
 *   `ChunkErrorBoundary` it composes.
 * - `StatusMessage` (`src/views/shared/`): a view, internal
 *   to the DS; rendered only by this frame's notice row in
 *   this host, so it uses the existing `./StatusMessage` copy
 *   (#185).
 * - `ConsentBannerView` / `InstallBannerView`
 *   (`src/views/shared/`): views the shell renders internally
 *   (per the banner note above); they use the existing
 *   `./ConsentBannerView` and `./InstallBannerView` copies
 *   (#185), whose prop shapes are the banner data types
 *   below. Their widgets and the voice hook stay on
 *   @spudly/ui.
 */

export type AppShellPageNavItem = AppTopBarNavItem;

export type AppShellPageNavItemKind = AppTopBarNavItemKind;

export type AppShellPageAction = AppTopBarAction;

export type AppShellPageSearch = AppTopBarSearch;

/** The contextual (slim) header as data (#974): the AppTopBar contextual-header shape, aliased per the page-prop rule. */
export type AppShellPageContextualHeader = AppTopBarContextualHeader;

/** The consent banner as data (#879): the ConsentBannerView prop shape, aliased per the page-prop rule. */
export type AppShellPageConsentBanner = ConsentBannerViewProps;

/** The install banner as data (#879): the InstallBannerView prop shape, aliased per the page-prop rule. */
export type AppShellPageInstallBanner = InstallBannerViewProps;

/** The bottom tab bar as data (#933): the TabBarView prop shape, aliased per the page-prop rule. */
export type AppShellPageTabBar = TabBarViewProps;

/**
 * One bottom-nav tab as data (#1079) is TabBarViewTab, reached
 * through AppShellPageTabBar's `tabs` — it carries no separate
 * alias here because `AppShellPageTabBarTab` below is Emindray's
 * host tab shape (the DS alias of that name named the frame's
 * tab, whose shape this host's tabs map onto).
 */

/** The tab bar's presentation (#1181): "standard" (tabbed) or "immersive" (no tab selected, bar suppressed, override surface shown). */
export type AppShellPageTabBarPresentation = TabBarViewPresentation;

/**
 * The nav-item type a bottom-nav tab passes (#1079): the
 * shared nav-item enum (the same values as
 * `AppShellPageNavItemKind` for the web nav). The frame renders
 * its own web icon for the type, on web and native alike;
 * hosts never supply an icon.
 */
export type AppShellPageTabBarTabType = TabBarViewTabType;

/** The feedback bubble as data + slot (#1046): the FeedbackBubbleView prop shape, aliased per the page-prop rule — its `children` slot carries the host's feedback form. */
export type AppShellPageFeedbackBubble = FeedbackBubbleViewProps;

export type AppShellPageFrameProps = {
  /**
   * The brand wordmark: its label and its home destination.
   * `mark` (#726) names the brand's DS-owned graphic mark as
   * data — the top bar renders the DS's own artwork before the
   * wordmark; omit it for a brand with no mark (Emindray,
   * today), which renders the wordmark alone exactly as before.
   */
  /**
   * The brand wordmark. Required for the standard header;
   * omit it only when `contextualHeader` is the page's sole
   * header (with no brand supplied, the slim bar renders at
   * every width — there is no standard header to switch to).
   */
  brand?: { label: string; href: string; mark?: BrandMarkName };
  /** The routed nav items as data, in display order. */
  navItems?: AppShellPageNavItem[];
  /** The nav list's accessible name (e.g. "Emindray sections"). */
  navLabel?: string;
  /**
   * The active nav item's id — the host derives it from its
   * route — or null when no item is current.
   */
  activeItemId?: string | null;
  /**
   * The contextual header (#974): when supplied, the shell
   * renders the slim contextual bar (back link + page title +
   * optional icon-only share / favorite actions) on native and
   * on web below the desktop breakpoint, and the STANDARD top
   * bar (brand, nav, search, actions) on web at desktop width
   * (#1069 — the switch is the DS's viewport decision, never
   * the host's: hosts supply this prop and their standard
   * header data unconditionally and write no viewport code).
   * Omit the standard header data (brand above all) and the
   * slim bar renders at every width, as before #1069.
   */
  contextualHeader?: AppShellPageContextualHeader | null;
  /**
   * The header search, as data (#542): forwarded to the top
   * bar, which renders the DS SearchField between the nav and
   * the actions inside a search landmark. The host supplies
   * the accessible name, placeholder, and controlled value
   * (seeded/reflected from its route state) plus change and
   * submit callbacks. Omit or pass null for no header search.
   */
  search?: AppShellPageSearch | null;
  /** The top-bar's right-side actions (e.g. Sign in / account). */
  actions?: AppShellPageAction[];
  /**
   * An optional non-blocking notice (#765), as data: a message
   * plus an optional recovery action ({ label, onPress } — a
   * callback, never an href, per #248). When present it renders
   * between the top bar and the content slot via the banner Row /
   * StatusMessage (the polite live region announces it); the
   * page content stays mounted underneath. When absent, no
   * notice renders and the shell is unchanged.
   */
  notice?: { message: string; action?: { label: string; onPress: () => void } };
  /**
   * The analytics consent banner as data (#879): when present,
   * the shell renders ConsentBannerView itself (bottom-pinned)
   * after the content slot. The banner's copy crosses as data;
   * its accept/decline labels default to the voice object's
   * consentBannerView labels when omitted. The consent state
   * and its side effects stay host-side — only the accept /
   * decline intents cross. Omit (or pass null) while consent
   * is not outstanding and no banner renders.
   */
  consentBanner?: AppShellPageConsentBanner | null;
  /**
   * The mobile-app install banner as data (#879): when
   * present, the shell renders InstallBannerView itself
   * (top-pinned) after the content slot. The message and the
   * app-store links cross as data (hrefs, per #248); dismissal
   * is a bare callback and the dismissal state stays
   * host-side. Omit (or pass null) once dismissed and no
   * banner renders.
   */
  installBanner?: AppShellPageInstallBanner | null;
  /**
   * The bottom tab bar as data (#933): when present, the shell
   * renders TabBarView itself after the content slot, at the
   * shell's bottom edge — the native tab bar for hosts whose
   * navigator's own bar carries no DS surface. Tabs cross as
   * identity data only (id + label + the nav-item `type`,
   * #1079 — that, not its `id`, is the icon contract; the id
   * lookup is only the legacy #880 fallback): the view picks
   * each tab's glyph from the shared map and inks it from the
   * theme; selection is a bare callback and the active-tab
   * state stays host-side. Omit (or pass null) — as every web
   * host does — and no bar renders; the shell is unchanged.
   * The bar is shell layout, not navigator chrome, so
   * hide-on-keyboard does not apply: a host that wants it gone
   * while the keyboard is up omits the prop (keyboard state is
   * host-owned data).
   *
   * Immersive presentation (#1181): see the frame header.
   */
  tabBar?: AppShellPageTabBar | null;
  /**
   * The floating feedback bubble as data + slot (#1046): when
   * present, the shell renders FeedbackBubbleView itself after
   * the content slot (the view pins itself to the viewport's
   * bottom-right). The open state and toggle cross as data and
   * a bare callback; the host's feedback form crosses as the
   * prop shape's `children` slot. The gating that decides
   * whether the bubble exists at all stays host-side — omit
   * (or pass null) while it is gated off and no bubble renders.
   */
  feedbackBubble?: AppShellPageFeedbackBubble | null;
  /**
   * The page footer (#410): caller-supplied BigFooter data, in
   * the standard shape every page takes. Omitted, no footer
   * band renders.
   */
  footer?: BigFooterData;
  /**
   * Recovery action for a failed lazy chunk, forwarded to the
   * internal boundary. Omit it where the boundary's default (a
   * full page reload on web) is right.
   */
  onReload?: () => void;
  /**
   * The lazy slot's remount key. Defaults to the active nav
   * item's id (or "page" while no item is current); pass it
   * when routes need finer keys.
   */
  contentKey?: string;
  /** The host's current page, rendered through the lazy slot. */
  children: ReactNode;
};

/**
 * The absorbed shell frame (#274): shared top-bar (brand, nav,
 * actions), the current page slotted through the internal lazy
 * boundary, and the one BigFooter when the host supplies footer
 * data. Formerly @spudly/ui's AppShellPage; see the frame
 * header above for the contract and the ownership split.
 */
export function AppShellPageFrame({
  brand,
  contextualHeader,
  navItems,
  navLabel,
  activeItemId,
  search,
  actions,
  notice,
  consentBanner,
  installBanner,
  tabBar,
  feedbackBubble,
  footer,
  onReload,
  contentKey,
  children,
}: AppShellPageFrameProps) {
  const immersiveContent =
    tabBar?.presentation === "immersive" && tabBar.activeTabId === null
      ? tabBar.immersiveContent
      : undefined;
  const isImmersive = immersiveContent !== undefined;
  return (
    <BigFooterShell footer={footer} scrollMode="content">
      <ScreenContainer>
        {installBanner ? <InstallBannerView {...installBanner} pinning="flow" /> : null}
        {contextualHeader ? (
          <ContextualTopBar
            header={contextualHeader}
            standard={
              brand === undefined
                ? null
                : {
                    brand,
                    navItems: navItems ?? [],
                    activeItemId: activeItemId ?? null,
                    ...(navLabel === undefined ? null : { navLabel }),
                    ...(search === undefined ? null : { search }),
                    ...(actions === undefined ? null : { actions }),
                  }
            }
          />
        ) : brand === undefined ? null : (
          <AppTopBar
            brand={brand}
            navItems={navItems ?? []}
            activeItemId={activeItemId ?? null}
            {...(navLabel === undefined ? null : { navLabel })}
            {...(search === undefined ? null : { search })}
            {...(actions === undefined ? null : { actions })}
          />
        )}
        {notice ? (
          <Row middle between gap="l">
            <StatusMessage message={notice.message} />
            {notice.action ? (
              <Button onPress={notice.action.onPress}>{notice.action.label}</Button>
            ) : null}
          </Row>
        ) : null}
        <LazySlot
          key={contentKey ?? (isImmersive ? "immersive" : (activeItemId ?? "page"))}
          {...(onReload === undefined ? null : { onReload })}
        >
          {isImmersive ? immersiveContent : children}
        </LazySlot>
        {consentBanner ? <ConsentBannerView {...consentBanner} /> : null}
        {isImmersive ? null : tabBar ? <TabBarView {...tabBar} /> : null}
        {feedbackBubble ? <FeedbackBubbleView {...feedbackBubble} /> : null}
      </ScreenContainer>
    </BigFooterShell>
  );
}

