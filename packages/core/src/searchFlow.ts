import type { Verse } from "@memorize/types";

import { isSameVerse, suppliesMissingVerseIdentity, type ScriptureDataSource } from "./scripture";
import type { MemorizeStore } from "./storeTypes";

/**
 * The search hosts' shared state logic (#49/#96): the native
 * SearchScreen and the web SearchTab are mirrors, so the
 * transitions both perform — running a search against the data
 * source, composing errors, mapping results to the page's
 * view-model shape, and saving through a rejection-handled path —
 * live here once, in the logic package, instead of in each host.
 */

/** One search result as the hosts' page renders it: the verse's id, reference, and text, plus whether it is already in the library. */
export type SearchResultItem = {
  id: string;
  reference: string;
  text: string;
  added: boolean;
};

/** The page-facing error text for a caught failure: the error's own message when it carries one, otherwise the caller's localized fallback. */
export function errorMessageFor(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Results cross to the page as {id, reference, text, added} view-models; `added` is derived from the library by verse identity. */
export function toSearchResultItems(
  results: readonly Verse[],
  libraryVerses: readonly Verse[],
): SearchResultItem[] {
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
 * Run one search and compute the state the host applies. A
 * failed search is not a completed one: it clears stale results
 * and keeps `searched` false so the page shows the error alone.
 * On success the host sets the results before the searched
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
    // is rendered: a result that matches a pre-#79 save only via
    // the legacy bridge (isSameVerse) renders as a disabled
    // "Added" button, so its addVerse path — the one that persists
    // the verified chunk identity onto the stored entry — would
    // never run and the entry would stay key-less, letting a
    // DIFFERENT document with the same title + text keep matching
    // it through the fallback. Calling addVerse for exactly those
    // bridge-matched, still-incomplete entries runs the store's
    // reconciliation branch (it annotates, never duplicates);
    // store state is re-read per result because a reconciliation
    // updates it synchronously. This happens here, not during
    // render — render must not mutate the store.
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
