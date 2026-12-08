/**
 * The canonical auth destinations on native (#149 T2):
 * `emindray://sign-in`, `emindray://sign-up`,
 * `emindray://forgot-password`, and `emindray://reset-password` —
 * the hrefs the @spudly/ui auth pages link to. The host handles the
 * deep link and opens the matching screen as its override surface,
 * the same pattern as drill links (see drillLink.ts).
 * `emindray://settings` is the way back: it clears the auth surface
 * and lands on the Settings tab. Returns null for every other URL.
 */
export type AuthRoute = "sign-in" | "sign-up" | "forgot-password" | "reset-password";

const AUTH_ROUTES: AuthRoute[] = ["sign-in", "sign-up", "forgot-password", "reset-password"];

export function authRouteFromUrl(url: string): AuthRoute | "settings" | null {
  const match = /^(?:emindray|memorize):\/\/([a-z-]+)\/?$/.exec(url);
  if (!match?.[1]) {
    return null;
  }
  if (match[1] === "settings") {
    return "settings";
  }
  return (AUTH_ROUTES as string[]).includes(match[1]) ? (match[1] as AuthRoute) : null;
}

/**
 * Route one incoming URL — a cold-start initial URL or a warm
 * "url" event — to the auth surface: an auth link opens its screen,
 * the settings link closes the surface back to the Settings tab,
 * and every other URL is ignored.
 */
export function routeAuthUrl(
  url: string | null | undefined,
  openRoute: (route: AuthRoute) => void,
  openSettings: () => void,
): void {
  if (!url) {
    return;
  }
  const route = authRouteFromUrl(url);
  if (route === "settings") {
    openSettings();
  } else if (route) {
    openRoute(route);
  }
}
