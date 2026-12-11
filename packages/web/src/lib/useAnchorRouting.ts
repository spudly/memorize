import { useEffect } from "react";

import { authRouteFromPath, type AuthRoute } from "../auth/AuthSurface";

import { tabFromPath, type Tab } from "./tabRouting";

const isModifiedClick = (event: MouseEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** The in-app href a plain click names, or null when the click is not the host's to route. */
const plainClickHref = (event: MouseEvent): string | null => {
  if (event.defaultPrevented || event.button !== 0 || isModifiedClick(event)) {
    return null;
  }
  const anchor = (event.target as HTMLElement | null)?.closest("a[href]");
  const href = anchor?.getAttribute("href");
  return href?.startsWith("/") ? href : null;
};

/** The standalone legal pages (#200/#201/#202), keyed by their paths. */
export type LegalPage = "consent" | "privacy" | "terms";

export const LEGAL_PATHS: Record<LegalPage, string> = {
  consent: "/privacy/consent",
  privacy: "/privacy",
  terms: "/terms",
};

export const legalPageFromPath = (path: string): LegalPage | null => {
  const normalized = path.replace(/\/$/, "");
  const entry = (Object.entries(LEGAL_PATHS) as [LegalPage, string][]).find(
    ([, p]) => p === normalized,
  );
  return entry ? entry[0] : null;
};

type AnchorHandlers = {
  onOpenTab: (tab: Tab) => void;
  onOpenAuth: (route: AuthRoute) => void;
  onOpenLegal: (page: LegalPage) => void;
};

const makeClickHandler =
  ({ onOpenTab, onOpenAuth, onOpenLegal }: AnchorHandlers) =>
  (event: MouseEvent): void => {
    const href = plainClickHref(event);
    if (href === null) {
      return;
    }
    const legalPage = legalPageFromPath(href);
    if (legalPage !== null) {
      event.preventDefault();
      onOpenLegal(legalPage);
      return;
    }
    const pathTab = tabFromPath(href);
    if (pathTab !== null) {
      event.preventDefault();
      onOpenTab(pathTab);
      return;
    }
    const route = authRouteFromPath(href);
    if (route !== null) {
      event.preventDefault();
      onOpenAuth(route);
    }
  };

/**
 * Intercept in-app clicks on the shell's real anchors (#199):
 * tab and auth paths stay in-page (pushState via the open
 * callbacks) instead of reloading the app. Modified clicks
 * (new tab / window) and external links keep the browser's
 * default behavior.
 */
export function useAnchorRouting(handlers: AnchorHandlers): void {
  useEffect(() => {
    const onClick = makeClickHandler(handlers);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
    };
  });
}
