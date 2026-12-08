/**
 * The canonical drill destination on native (DS #425):
 * `emindray://drill/<id>`. MyVersesPage rows link here (the DS
 * Button href form opens the href through the platform link
 * path); the host handles the deep link and opens the drill
 * screen for that verse. Returns null for every other URL.
 * The pre-rename `memorize://` scheme is still accepted as a
 * fallback so links shared before the Emindray rename (#163)
 * keep working.
 */
export function drillIdFromUrl(url: string): string | null {
  const match = /^(?:emindray|memorize):\/\/drill\/([^/?#]+)\/?$/.exec(url);
  if (!match?.[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/**
 * Route one incoming URL — a cold-start initial URL or a warm
 * "url" event — to the drill screen: only a canonical drill link
 * opens a drill, and the decoded verse id is what gets handed over.
 */
export function routeDrillUrl(url: string | null | undefined, openDrill: (verseId: string) => void): void {
  if (!url) {
    return;
  }
  const id = drillIdFromUrl(url);
  if (id) {
    openDrill(id);
  }
}
