import { useState } from "react";
import { VerseSearchPage } from "@spudly/ui";
import { useLingui } from "@lingui/react";
import {
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchResultItems,
  type MemorizeStore,
  type ScriptureDataSource,
  type Verse,
} from "@memorize/core";

/**
 * Search tab host (#49): renders the DS VerseSearchPage and keeps
 * every piece of state and business logic app-side — the query
 * text, the search against the scripture data source, the error
 * composition (the caught error's message, or the "Search failed"
 * fallback), and the store mutation all live in @memorize/core (searchFlow);
 * this screen owns only the React state. Results cross the
 * boundary as {id, reference, text, added} view-models; the page
 * reports an add by id and the host resolves it back to the full
 * Verse the store action takes.
 *
 * The page brings its own ScreenContainer shell (scrollable off),
 * per its DS contract; the app chrome — the "Memorize" title and
 * the tab bar in App.tsx — stays app-side.
 */
type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
  /** The scripture data source to search for verses. */
  dataSource: ScriptureDataSource;
  /** Whether search is using the demo data source. */
  usingDemo: boolean;
};

export default function SearchScreen({ store, dataSource, usingDemo }: Props) {
  const { i18n } = useLingui();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Verse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);

  const libraryVerses = store.getState().data.verses.map((entry) => entry.verse);

  const saveVerse = (verse: Verse): void => {
    saveVerseHandled(
      store,
      verse,
      i18n._({ id: "search.saveFailed", message: "Couldn't save that verse" }),
      setError,
    );
  };

  const runSearch = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    try {
      const outcome = await runSearchFlow({
        dataSource,
        store,
        query,
        searchFailedFallback: i18n._({ id: "search.failed", message: "Search failed" }),
        saveVerse,
      });
      setResults(outcome.results);
      setSearched(outcome.searched);
      setError(outcome.error);
    } finally {
      setBusy(false);
    }
  };

  const items = toSearchResultItems(results, libraryVerses);

  const handleAddVerse = (verseId: string): void => {
    const verse = findVerseById(results, verseId);
    if (verse) {
      saveVerse(verse);
    }
  };

  return (
    <VerseSearchPage
      query={query}
      onQueryChange={setQuery}
      onSearch={() => void runSearch()}
      isSearching={busy}
      usingDemo={usingDemo}
      errorMessage={error}
      results={items}
      hasSearched={searched}
      onAddVerse={handleAddVerse}
    />
  );
}
