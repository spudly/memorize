import { useState, type FC } from "react";
import { VerseSearchPage } from "@emindray/client/VerseSearchPage";
import { useLingui } from "@lingui/react";
import {
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchResultItems,
  type MemorizeStore,
  type ScriptureDataSource,
  type Verse,
} from "@emindray/client";

/**
 * Search tab host (#49): renders the VerseSearchPage in
 * @emindray/client (migrated from @spudly/ui, #186); all state
 * and business logic stay app-side — query, search, error
 * composition (caught message or "Search failed" fallback), and
 * store mutation live in @emindray/client (searchFlow); this screen
 * owns only React state. Results cross as {id, reference, text,
 * added} view-models; an add by id resolves back to the full Verse
 * the store action takes. The page brings its own ScreenContainer
 * shell (scrollable off); the app chrome stays app-side.
 */
type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
  /** The scripture data source to search for verses. */
  dataSource: ScriptureDataSource;
  /** Whether search is using the demo data source. */
  usingDemo: boolean;
};

const SearchScreen: FC<Props> = ({ store, dataSource, usingDemo }) => {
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
      onSearch={() => {
        runSearch().catch(() => {
          // runSearch reports failures through the page's error
          // state; a rejection here has no further channel.
        });
      }}
      isSearching={busy}
      usingDemo={usingDemo}
      errorMessage={error}
      results={items}
      hasSearched={searched}
      onAddVerse={handleAddVerse}
    />
  );
};

export default SearchScreen;
