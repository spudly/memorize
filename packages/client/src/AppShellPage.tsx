import type { ReactNode } from "react";
import {
  AppShellPage as DsAppShellPage,
  type AppShellPageAction,
  type AppShellPageConsentBanner,
  type AppShellPageInstallBanner,
  type AppShellPageNavItemKind,
  type BigFooterData,
} from "@spudly/ui";

/**
 * AppShellPage (#199): Emindray's WEB host shell — the routed
 * DS frame page (@spudly/ui's AppShellPage) composed with
 * Emindray's chrome data, mirroring how Eciperay's host
 * composes the same shell (@eciperay/client's AppShellPage
 * with Eciperay's brand / nav / footer data). Stephen asked
 * for "a similar header and footer to what eciperay has"
 * (2026-12-10); the DS owns the shell's design (top bar,
 * BigFooter), and this host composition owns only the
 * content — brand, nav items as data, header actions, and
 * one shared footer data object.
 *
 * Scope is WEB ONLY (Stephen, 2026-12-10): the native app's
 * navigation is being rethought separately (design-system
 * #1178), and the native host keeps rendering TabbedShellPage.
 * There is NO header search (Stephen, 2026-12-10): Search
 * stays a nav item, so no `search` data crosses to the shell.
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
 * auth case, when NO nav item is current), and hands the DS
 * shell the footer and header actions as data.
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
 * in as tab content; the DS shell renders the active surface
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

/** One of Emindray's tabs, as nav data for the routed shell. */
export type AppShellPageTab = {
  /** The tab's identity — the value `activeTabId` names. It is NOT the icon contract: pass `type` for the icon. */
  id: string;
  /**
   * The tab's nav-item kind (#880/#1079): the semantic section
   * it leads to. The DS renders its own web icon for the kind.
   * Omit it and the item renders label-only (Emindray's four
   * tabs have no kind in the shared nav-item enum today, so
   * they render label-only, exactly as TabbedShellPage's tabs
   * did).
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
   * the DS shell's lazy slot while this tab is active.
   */
  content: ReactNode;
};

/** A header action as data: the DS AppShellPage action shape, aliased per the page-prop rule. */
export type EmindrayAppShellAction = AppShellPageAction;

/** The consent banner as data (#879): the DS shell's consent-banner prop shape, aliased per the page-prop rule. */
export type EmindrayAppShellConsentBanner = AppShellPageConsentBanner;

/** The install banner as data (#879): the DS shell's install-banner prop shape, aliased per the page-prop rule. */
export type EmindrayAppShellInstallBanner = AppShellPageInstallBanner;

/** The footer as data (#410): the ONE BigFooter data object, aliased per the page-prop rule. */
export type EmindrayAppShellFooter = BigFooterData;

export type AppShellPageProps = {
  /** The brand wordmark — the host's app name (e.g. "Emindray"). Its home destination is the first tab's href. */
  brandLabel: string;
  /** The nav list's accessible name (Emindray's shell: "Emindray sections"). */
  navLabel?: string;
  /** The tabs to render as nav items, in display order; each carries its id, label, href, and content. */
  tabs: AppShellPageTab[];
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
   * callback, never an href, per #248), forwarded to the DS
   * shell, which renders it between the top bar and the
   * content slot.
   */
  notice?: { message: string; action?: { label: string; onPress: () => void } };
  /**
   * The analytics consent banner as data: when present, the
   * DS shell renders it itself after the content slot. Omit
   * (or pass null) while consent is not outstanding.
   */
  consentBanner?: AppShellPageConsentBanner | null;
  /**
   * The mobile-app install banner as data: when present, the
   * DS shell renders it itself after the content slot. Omit
   * (or pass null) once dismissed.
   */
  installBanner?: AppShellPageInstallBanner | null;
  /**
   * Recovery action for a failed lazy chunk, forwarded to the
   * DS shell's internal boundary. Omit it where the boundary's
   * default (a full page reload on web) is right.
   */
  onReload?: () => void;
  /**
   * The lazy slot's remount key, forwarded to the DS shell.
   * Defaults there to the active nav item's id; pass it when
   * override surfaces need finer keys (per-entity surfaces).
   */
  contentKey?: string;
  /**
   * The override surface (the drill / auth case): when
   * provided it replaces the active tab's content, rendered
   * through the DS shell's lazy slot like tab content. Omit
   * it to show the active tab's content.
   */
  children?: ReactNode;
};

/**
 * Emindray's web app shell: the DS AppShellPage composed with
 * Emindray's brand, its tabs as routed nav, the host's auth
 * actions, and the BigFooter data. Controlled — see the file
 * header for the contract and the ownership split.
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

  return (
    <DsAppShellPage
      brand={{ label: brandLabel, href: tabs[0]?.href ?? "/" }}
      navItems={tabs.map((tab) => ({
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
    </DsAppShellPage>
  );
}
