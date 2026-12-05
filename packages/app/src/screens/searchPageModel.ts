import { isSameVerse, suppliesMissingVerseIdentity } from "@memorize/core";
import type { MemorizeStore, ScriptureDataSource, Verse } from "@memorize/core";
import type { VerseSearchPageItem } from "@spudly/ui";

/**
 * State and business logic for the search host (#49), extracted so
 * the transitions are testable without rendering the screen: the
 * query execution against the app's data source, the error
 * composition, the result view-model mapping, and the store
 * mutation all live here; the screen owns only the React state
 * these functions compute over.
 */

/** The page-facing error text for a caught failure: the error's own message when it carries one, otherwise the caller's localized fallback. */
export function errorMessageFor(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Results cross to the page as {id, reference, text, added} view-models; `added` is derived from the library by verse identity. */
export function toSearchPageItems(
  results: readonly Verse[],
  libraryVerses: readonly Verse[],
): VerseSearchPageItem[] {
  return results.map((verse) => ({
    id: verse.id,
    reference: verse.reference,
    text: verse.text,
    added: libraryVerses.some((saved) => isSameVerse(saved, verse)),
  }));
}

/** An add reported by the page as an id resolves back to the full Verse the store action takes. */
export function findVerseById(results: readonly Verse[], verseId: string): Verse | undefined {
  return results.find((v) => v.id === verseId);
}

/**
 * Fire-and-forget save with rejection handling (#91): addVerse's
 * persistence can reject, so a failure surfaces on the page's
 * error channel instead of dying as an unhandled rejection with
 * the verse silently unsaved.
 */
export function saveVerseHandled(
  store: MemorizeStore,
  verse: Verse,
  saveFailedFallback: string,
  reportError: (message: string) => void,
): void {
  store.actions.addVerse(verse).catch((error: unknown) => {
    reportError(errorMessageFor(error, saveFailedFallback));
  });
}

export type SearchOutcome = {
  results: Verse[];
  searched: boolean;
  error: string | null;
};

/**
 * Run one search and compute the state the screen applies. A
 * failed search is not a completed one: it clears stale results
 * and keeps `searched` false so the page shows the error alone.
 * On success the caller sets the results before the searched
 * flag (the outcome carries them in that order by construction).
 */
export async function runSearchFlow(args: {
  dataSource: ScriptureDataSource;
  store: MemorizeStore;
  query: string;
  searchFailedFallback: string;
  saveVerse: (verse: Verse) => void;
}): Promise<SearchOutcome> {
  const { dataSource, store, query, searchFailedFallback, saveVerse } = args;
  try {
    const found = await dataSource.search(query);
    // Reconcile legacy saves as results arrive, BEFORE membership
    // is rendered (see the web host for the full rationale): a
    // result that matches a pre-#79 save only via the legacy
    // bridge renders as "Added", so its addVerse path — the one
    // that persists the verified chunk identity — would never run.
    for (const result of found) {
      const needsReconcile = store
        .getState()
        .data.verses.some(
          (entry) =>
            suppliesMissingVerseIdentity(entry.verse, result) && isSameVerse(entry.verse, result),
        );
      if (needsReconcile) {
        saveVerse(result);
      }
    }
    return { results: found, searched: true, error: null };
  } catch (error) {
    return { results: [], searched: false, error: errorMessageFor(error, searchFailedFallback) };
  }
}
