import type { ReactNode } from "react";
import {
  AppTopBar,
  BigFooterShell,
  Button,
  ContextualTopBar,
  FeedbackBubbleView,
  Row,
  ScreenContainer,
  TabBarView,
  type AppTopBarAction,
  type AppTopBarContextualHeader,
  type AppTopBarNavItem,
  type AppTopBarNavItemKind,
  type AppTopBarSearch,
  type BigFooterData,
  type BrandMarkName,
  type FeedbackBubbleViewProps,
  type TabBarViewPresentation,
  type TabBarViewProps,
  type TabBarViewTabType,
} from "@spudly/ui";

import { ConsentBannerView, type ConsentBannerViewProps } from "./ConsentBannerView";
import { InstallBannerView, type InstallBannerViewProps } from "./InstallBannerView";
import { LazySlot } from "./LazySlot";
import { StatusMessage } from "./StatusMessage";

/**
 * AppShellPage (#199, #205): Emindray's ONE host shell — the
 * shell frame (absorbed into this package under #274, see
 * the frame section below) composed with Emindray's chrome
 * data, mirroring how Eciperay's host composes its own shell
 * copy (@eciperay/client's AppShellPage with Eciperay's
 * brand / nav / footer data). Stephen asked for "a similar
 * header and footer to what eciperay has" (2026-12-10); the
 * frame owns the shell's design (top bar, bottom tab bar,
 * BigFooter), and this host composition owns only the
 * content — brand, sections as data, header actions, and one
 * shared footer data object.
 *
 * One shell, two section forms (#205, DS #1178/#1181): the
 * web host passes its sections as routed nav items (the
 * `tabs` form below), and the native host passes the same
 * four sections as bottom-tab-bar data (the `onTabSelect`
 * form — see AppShellPageTabBarTab): the frame renders its
 * own bottom bar from that data, so neither host renders
 * its own tab bar or header, and neither hard-codes a tab
 * tint or icon. There is NO header search (Stephen,
 * 2026-12-10): Search stays a section, so no `search` data
 * crosses to the shell.
 *
 * Tabs as nav (the routed shell's contract): Emindray's four
 * tabs (My verses / Search / Review / Settings) cross as nav
 * items — each tab carries the `href` of its canonical path
 * ("/", "/search", "/review", "/settings") because a nav item
 * navigates, so it is a link (#248). The WEB HOST owns what
 * those paths mean: it derives the active tab from the path
 * on load and on history navigation, and intercepts in-app
 * link clicks so tab switches stay in-page (no reload) — the
 * same path-driven routing the host already uses for
 * `/drill/:id` and the auth paths. This page owns none of
 * that: it maps tab data to nav data, renders the active
 * tab's surface (or the override `children` — the drill /
 * auth case, when NO nav item is current), and hands the
 * frame the footer and header actions as data.
 *
 * Typed sections (#205, DS #1181): every tab carries its
 * section `type`, so the frame renders its own icon for the
 * section instead of label-only — verses → `verses`, search
 * → `find` (the DS names the search section `find`: `search`
 * already names the header search), review → `review`,
 * settings → `settings`. The host never supplies an icon
 * name, a glyph, or a tint.
 *
 * Immersive override (#205, DS #1181): a deep flow is
 * modeled ONLY as the immersive presentation — the drill
 * (`memorize://drill/<id>` / `/drill/:id`) and the signed-in
 * auth surfaces. While one shows, `activeTabId` is null and
 * the surface crosses as the override (`children` on web;
 * the tab bar's `immersiveContent` on native, with the
 * frame's bottom bar suppressed). Signed-in auth surfaces use
 * this same immersive/override presentation — never a second
 * shell shape.
 *
 * Signed-in / signed-out (as Eciperay's shell handles both):
 * the header `actions` cross as data from the host, which
 * derives them from its auth state — signed out, Sign in /
 * Create account actions; signed in, an account action
 * naming the signed-in user. The footer likewise crosses as
 * data; the host builds its columns from live destinations
 * only.
 *
 * Footer (#199, Stephen's sequencing): the BigFooter shipped
 * its structure first with only links that exist — no dead
 * links — and the Legal column lit up one link at a time as
 * the legal pages landed: Privacy Policy (/privacy, #200),
 * Terms of Service (/terms, #201), and Consent Preferences
 * (/privacy/consent, #202). All three pages have landed, so
 * the host's footer data now carries the full Legal column.
 * Store and social links are empty arrays — Emindray has no
 * store listings or socials to link yet, and an empty section
 * renders nothing.
 *
 * Lazy content: hosts define lazy components and pass them
 * in as tab content; the frame renders the active surface
 * through its internal LazySlot (Suspense + the DS loading
 * state + the internal ChunkErrorBoundary fallback), so the
 * host never imports the boundary — the same contract
 * TabbedShellPage's slot gave this app's tabs. The slot is
 * keyed by the active nav item by default; a host that needs
 * finer keys (per-entity override surfaces) passes
 * `contentKey`.
 *
 * Placement follows the migrated pages (#185/#190): the page
 * lives in @emindray/client and is exported from the package's
 * `./AppShellPage` subpath, never the barrel — the barrel
 * stays free of @spudly/ui so plain-Node consumers of the
 * engine never load it.
 */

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

/** One of Emindray's tabs, as nav data for the routed shell. */
export type AppShellPageTab = {
  /** The tab's identity — the value `activeTabId` names. It is NOT the icon contract: pass `type` for the icon. */
  id: string;
  /**
   * The tab's nav-item kind (#880/#1079, #1181): the semantic
   * section it leads to. The frame renders its own icon for the
   * kind. Every Emindray tab passes one (#205): verses →
   * `verses`, search → `find`, review → `review`, settings →
   * `settings`. Omit it and the item renders label-only.
   */
  type?: AppShellPageNavItemKind;
  /** The tab's visible label — also its accessible name. */
  label: string;
  /**
   * The tab's canonical path — a nav item navigates, so it is
   * a link with an href (#248). The web host derives the
   * active tab from this path and intercepts in-app clicks on
   * it (see the file header).
   */
  href: string;
  /**
   * The tab's surface: the host's content for this tab (a page,
   * or a lazy component the host defined), rendered through
   * the frame's lazy slot while this tab is active.
   */
  content: ReactNode;
};

/**
 * One of Emindray's tabs, as bottom-tab-bar data for the
 * native shell (#205): the tab switches in-page content, so
 * it is a button with a selection callback (`onTabSelect` on
 * the props), never a link — it carries no `href`. Its
 * `type` is the icon contract, exactly as on the routed tab.
 */
export type AppShellPageTabBarTab = {
  /** The tab's identity — the value `activeTabId` names and `onTabSelect` reports. It is NOT the icon contract: pass `type` for the icon. */
  id: string;
  /** The tab's section kind (#1181): verses → `verses`, search → `find`, review → `review`, settings → `settings`. The frame renders its own icon for the kind. */
  type?: AppShellPageNavItemKind;
  /** The tab's visible label — also its accessible name. */
  label: string;
  /**
   * The tab's surface: the host's content for this tab,
   * rendered through the frame's lazy slot while this tab
   * is active.
   */
  content: ReactNode;
};

/** The bottom tab bar as data (#1181): the frame's tabBar shape, aliased per the page-prop rule. */
export type EmindrayAppShellTabBar = AppShellPageTabBar;

/** A header action as data: the frame's action shape, aliased per the page-prop rule. */
export type EmindrayAppShellAction = AppShellPageAction;

/** The consent banner as data (#879): the frame's consent-banner prop shape, aliased per the page-prop rule. */
export type EmindrayAppShellConsentBanner = AppShellPageConsentBanner;

/** The install banner as data (#879): the frame's install-banner prop shape, aliased per the page-prop rule. */
export type EmindrayAppShellInstallBanner = AppShellPageInstallBanner;

/** The footer as data (#410): the ONE BigFooter data object, aliased per the page-prop rule. */
export type EmindrayAppShellFooter = BigFooterData;

type AppShellPageBaseProps = {
  /** The brand wordmark — the host's app name (e.g. "Emindray"). Its home destination is the first tab's href. */
  brandLabel: string;
  /** The nav / tab list's accessible name (Emindray's shell: "Emindray sections"). */
  navLabel?: string;
  /**
   * The active tab's id, or null when no tab is current — the
   * drill / auth case: an override surface (`children`) is
   * showing instead of a tab's content.
   */
  activeTabId: string | null;
  /**
   * The top-bar's right-side actions, as data from the host's
   * auth state (see the file header): signed out, Sign in /
   * Create account; signed in, the account action. Omit while
   * the auth state is still settling and no actions render.
   */
  actions?: AppShellPageAction[];
  /**
   * The page footer, as ONE BigFooter data object built by
   * the host from live destinations only (see the file header
   * for the Legal-column sequencing). Omit it and no footer
   * band renders.
   */
  footer?: BigFooterData;
  /**
   * An optional non-blocking notice, as data: a message plus
   * an optional recovery action ({ label, onPress } — a
   * callback, never an href, per #248), forwarded to the
   * frame, which renders it between the top bar and the
   * content slot.
   */
  notice?: { message: string; action?: { label: string; onPress: () => void } };
  /**
   * The analytics consent banner as data: when present, the
   * frame renders it itself after the content slot. Omit
   * (or pass null) while consent is not outstanding.
   */
  consentBanner?: AppShellPageConsentBanner | null;
  /**
   * The mobile-app install banner as data: when present, the
   * frame renders it itself after the content slot. Omit
   * (or pass null) once dismissed.
   */
  installBanner?: AppShellPageInstallBanner | null;
  /**
   * Recovery action for a failed lazy chunk, forwarded to the
   * frame's internal boundary. Omit it where the boundary's
   * default (a full page reload on web) is right.
   */
  onReload?: () => void;
  /**
   * The lazy slot's remount key, forwarded to the frame.
   * Defaults there to the active nav item's id; pass it when
   * override surfaces need finer keys (per-entity surfaces).
   */
  contentKey?: string;
  /**
   * The override surface (the drill / auth case): when
   * provided it replaces the active tab's content, rendered
   * through the frame's lazy slot like tab content. Omit
   * it to show the active tab's content.
   */
  children?: ReactNode;
};

export type AppShellPageProps = AppShellPageBaseProps &
  (
    | {
        /** Routed form (web): the tabs to render as nav items, in display order; each carries its id, label, href, and content. */
        tabs: AppShellPageTab[];
        /** Never supplied in the routed form: navigation itself is the activation. */
        onTabSelect?: never;
      }
    | {
        /**
         * Tab-bar form (native, #205): the tabs to render in
         * the frame's bottom tab bar, in display order;
         * each carries its id, label, type, and content — no
         * href, because the tabs switch in-page content.
         */
        tabs: AppShellPageTabBarTab[];
        /** Called with a tab's id when the user selects it; the host stores it and passes it back as `activeTabId`. */
        onTabSelect: (tabId: string) => void;
      }
  );

/**
 * Emindray's app shell: the absorbed shell frame composed with
 * Emindray's brand, its sections as data (routed nav on web,
 * the bottom tab bar on native), the host's auth actions,
 * and the BigFooter data. Controlled — see the file header
 * for the contract and the ownership split.
 */
export function AppShellPage(props: AppShellPageProps) {
  const {
    brandLabel,
    navLabel,
    tabs,
    activeTabId,
    actions,
    footer,
    notice,
    consentBanner,
    installBanner,
    onReload,
    contentKey,
    children,
  } = props;

  const activeTab = tabs.find((tab) => tab.id === activeTabId);
  const content = children === undefined ? activeTab?.content : children;

  if (props.onTabSelect !== undefined) {
    // Tab-bar form (native, #205): the sections cross as
    // tabBar data and the frame renders its own bottom
    // bar. An override surface with no tab current is the
    // immersive presentation (#1181): the surface crosses as
    // the tab bar's immersiveContent and the bar is
    // suppressed — the drill / auth case, never a second
    // shell shape.
    const isImmersive = activeTabId === null && children !== undefined;
    return (
      <AppShellPageFrame
        // Tab-bar tabs carry no href; the brand's home
        // destination is the shell's "/" fallback, as in the
        // routed form when no tab supplies one.
        brand={{ label: brandLabel, href: "/" }}
        {...(navLabel === undefined ? null : { navLabel })}
        activeItemId={activeTabId}
        tabBar={{
          tabs: tabs.map((tab) => ({
            id: tab.id,
            label: tab.label,
            ...(tab.type === undefined ? null : { type: tab.type }),
          })),
          activeTabId,
          onTabSelect: props.onTabSelect,
          ...(navLabel === undefined ? null : { label: navLabel }),
          ...(isImmersive
            ? { presentation: "immersive" as const, immersiveContent: children }
            : null),
        }}
        {...(actions === undefined ? null : { actions })}
        {...(footer === undefined ? null : { footer })}
        {...(notice === undefined ? null : { notice })}
        {...(consentBanner === undefined ? null : { consentBanner })}
        {...(installBanner === undefined ? null : { installBanner })}
        {...(onReload === undefined ? null : { onReload })}
        {...(contentKey === undefined ? null : { contentKey })}
      >
        {content}
      </AppShellPageFrame>
    );
  }

  // Routed form: the tab-bar form returned above, so every
  // tab here carries its href.
  const routedTabs = tabs as AppShellPageTab[];
  return (
    <AppShellPageFrame
      brand={{ label: brandLabel, href: routedTabs[0]?.href ?? "/" }}
      navItems={routedTabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
        href: tab.href,
        ...(tab.type === undefined ? null : { kind: tab.type }),
      }))}
      {...(navLabel === undefined ? null : { navLabel })}
      activeItemId={activeTabId}
      {...(actions === undefined ? null : { actions })}
      {...(footer === undefined ? null : { footer })}
      {...(notice === undefined ? null : { notice })}
      {...(consentBanner === undefined ? null : { consentBanner })}
      {...(installBanner === undefined ? null : { installBanner })}
      {...(onReload === undefined ? null : { onReload })}
      {...(contentKey === undefined ? null : { contentKey })}
    >
      {content}
    </AppShellPageFrame>
  );
}
