/**
 * Tab routing for the web host (#199): the tabs' canonical
 * paths, and the path parsers the host routes by. The routed
 * AppShellPage's nav items are real links, so each tab names
 * the path it leads to; the host derives the active tab from
 * the path (on load and on history navigation) and intercepts
 * in-app clicks on these hrefs so a tab switch stays in-page,
 * exactly as it routes `/drill/:id` and the auth paths.
 */
export type Tab = "verses" | "search" | "review" | "settings";

export const TAB_IDS: Tab[] = ["verses", "search", "review", "settings"];

/** The tabs' canonical paths: My verses is home; the others are root-relative tab paths. */
export const TAB_HREFS: Record<Tab, string> = {
  verses: "/",
  search: "/search",
  review: "/review",
  settings: "/settings",
};

/** The tab a pathname names, or null for every other path (drill, auth, …). */
export function tabFromPath(pathname: string): Tab | null {
  const normalized = pathname.replace(/\/$/, "") || "/";
  for (const tab of TAB_IDS) {
    if (TAB_HREFS[tab] === normalized) {
      return tab;
    }
  }
  return null;
}

/**
 * The canonical drill destination on web (DS #425):
 * `/drill/:id`. MyVersesPage rows link here; the host parses
 * the path on load (and on history navigation) and opens the
 * drill session for that verse. Null for every other path.
 */
export function drillIdFromPath(pathname: string): string | null {
  const match = /^\/drill\/([^/]+)\/?$/.exec(pathname);
  if (!match?.[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}
