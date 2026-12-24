import type { ReactNode } from "react";
import type { BigFooterData } from "@spudly/ui/pages";

import { AppShellPageFrame } from "./AppShellPageFrame";
import type {
  AppShellPageAction,
  AppShellPageConsentBanner,
  AppShellPageInstallBanner,
  AppShellPageNavItemKind,
  AppShellPageTabBar,
} from "./AppShellPageFrame";

export { AppShellPageFrame } from "./AppShellPageFrame";
export type {
  AppShellPageAction,
  AppShellPageConsentBanner,
  AppShellPageContextualHeader,
  AppShellPageFeedbackBubble,
  AppShellPageFrameProps,
  AppShellPageInstallBanner,
  AppShellPageNavItem,
  AppShellPageNavItemKind,
  AppShellPageSearch,
  AppShellPageTabBar,
  AppShellPageTabBarPresentation,
  AppShellPageTabBarTabType,
} from "./AppShellPageFrame";


/**
 * AppShellPage (#199, #205): Emindray's ONE host shell — the
 * shell frame (absorbed into this package under #274; the
 * frame itself lives in ./AppShellPageFrame) composed with
 * Emindray's chrome data, mirroring how Eciperay's host composes its own shell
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
