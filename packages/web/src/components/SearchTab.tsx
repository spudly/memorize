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

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
  /** The scripture data source to search for verses. */
  dataSource: ScriptureDataSource;
  /** Whether search is using the demo data source. */
  usingDemo: boolean;
};

/**
 * Search tab host (#96): renders the VerseSearchPage in @emindray/client (migrated from @spudly/ui, #186) and keeps every piece of state and business logic app-side — the query, the search against the scripture data source, the error composition, and the store mutation all live in @emindray/client (searchFlow); this tab owns only the React state.
 * Results cross as {id, reference, text, added} view-models; an add reported by id resolves back to the full Verse the store action takes. The in-library state is derived from the store, not local click state: App re-renders this tab on every store change, so a result's button flips to "Added" in place the moment its add lands.
 * A verse that is already in the library (the store dedupes re-adds) shows "Added" from the start instead of an Add button that appears to do nothing (#56 item 5). Membership is by verse identity, not id alone (isSameVerse, in the model's mapping): a verse saved before #79 under a legacy title-slug id is already in the library even though this result's id differs from the saved copy's id.
 * Each chunk of a document is its own item — a different chunk of a saved document still shows Add.
 */
const SearchTab: FC<Props> = ({ store, dataSource, usingDemo }) => {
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

export default SearchTab;
