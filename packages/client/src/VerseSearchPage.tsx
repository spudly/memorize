import { Alert, Button, Card, FieldRow, ScreenContainer, SearchField, Spinner, Text } from "@spudly/ui/widgets";

import { BoundedList } from "./BoundedList";
import { EmptyState } from "./EmptyState";

/**
 * VerseSearchPage (#49): Memorize's verse search screen as a
 * controlled @spudly/ui page component — the first Memorize page
 * ported, with the Wave A discipline: the app keeps all state and
 * business logic (the query text, the search execution against its
 * scripture data source, the add-to-list store mutation) and
 * drives this view entirely through props. Nothing here imports an
 * app package or fetches anything.
 *
 * Placement: src/pages, exported from the package root (#298)
 * — pages are the package's only exports.
 *
 * Placement: migrated from @spudly/ui under memorize #186
 * (DS #1137 copy-then-fix migration) into this single copy
 * in @emindray/client (memorize #190 — the shared package
 * both hosts depend on). SearchScreen (app) and SearchTab
 * (web) both import this copy; its widget imports stay on
 * @spudly/ui. Behavior is preserved by the copy; any
 * behavior change is a separate issue.
 *
 * Dependent DS views — per-view decisions:
 * - `BoundedList` (DS `src/pages/shared/`): page scaffolding
 *   internal to the DS, not exported from @spudly/ui's root;
 *   in this host it was already copied under memorize #182
 *   with MemorizeReviewPage, so this page imports the shared
 *   host copy as `./BoundedList` — no second copy.
 * - `EmptyState` (DS `src/views/shared/`): a view, and views
 *   are internal to the DS (not root-exported); in this host
 *   it was already copied under memorize #182 with
 *   MemorizeReviewPage, so this page imports the shared host
 *   copy as `./EmptyState` — no second copy. The host copy
 *   carries no `icon` or `announce` prop (the DS icon registry
 *   and its live-region helper are likewise internal — see
 *   that file's header), so the DS original's decorative
 *   `icon="help"` and its `announce` flag on the no-results
 *   state are dropped here; its title, body, and Clear search
 *   action are unchanged.
 * - Widgets (`Alert`, `Button`, `Card`, `FieldRow`,
 *   `ScreenContainer`, `SearchField`, `Spinner`, `Text`):
 *   genuinely reused by every DS page — they stay in the DS
 *   behind the @spudly/ui widget export.
 *
 * Shell adaptation (mirroring memorize #189/#191/#192/#193):
 * the DS original wraps its content in BigFooterShell and
 * takes `footer` / `header` data props, but @spudly/ui 17.2.0
 * exports no footer shell at all — BigFooterShell and
 * BigFooter are internal to the DS (only the BigFooter data
 * types are public, for DS pages' own props). Neither host
 * ever supplied footer/header data (both compose this page
 * inside their own shells, which own the page chrome), so
 * this copy drops the shell wrapper and the footer/header
 * props and renders its content directly in
 * ScreenContainer. Restoring a DS footer inside this page
 * needs the DS to export the shell — a design-system
 * follow-up, not a host-side reimplementation.
 *
 * Which screen this is: the app's Search tab (SearchScreen in
 * spudly/memorize packages/app). The app chrome — its "Memorize"
 * title and the tab bar — stays app-side, like the Meals hub
 * chrome in Wave A: the tab switch selects between pages, so it is
 * navigation, not part of this view. The screen's own heading
 * ("Search verses") is part of the view and renders here.
 *
 * It is NOT the #44 Pages/Memorize "HomeVerseSearch" demo: that
 * demo fused this screen and the Verses tab into one invented
 * composition — a labeled search field with a different
 * placeholder, a "Continue" section with a "Resume session"
 * button, and recent-verse cards with hints. None of that exists
 * in the app. The real screen is a search row and a results list,
 * and this page mirrors exactly that; where the demo and the app
 * disagree, the app — and this page — win.
 *
 * The composition mirrors the app screen element for element,
 * inside the same shell the app renders it in (the default
 * ScreenContainer with scrolling off, whose padding and section
 * gap the screen's fragment relies on):
 * - The demo-mode notice: when the app has no API key it searches
 *   a built-in demo set and says so in an info alert above the
 *   search row. The text is the app's, verbatim; `usingDemo`
 *   carries the one fact the view needs.
 * - The placeholder's keyword example is mode-aware (#276):
 *   the demo set contains no "charity" verse, so suggesting it
 *   in demo mode sent the user's first search to an empty list.
 *   In demo mode the example is "weakness" — the demo set
 *   answers it with Ether 12:27, the reference example both
 *   modes share; the full library keeps "charity".
 * - The search row: the DS SearchField and a Search button. Both
 *   submitting the field (its submit-editing signal) and pressing
 *   the button fire the same `onSearch` — in the app both invoke
 *   the one search routine. The button's disabled rule is the
 *   app's formula, derived from props: searching, or a blank
 *   (whitespace-only) query.
 * - The error alert: the app catches a failed search and shows
 *   the error's message; the message crosses the boundary as a
 *   string (`errorMessage`, null when there is none) because
 *   composing it — the caught error's message, or the app's
 *   "Search failed" fallback — is the app's business.
 * - The busy spinner renders above the list while a search is in
 *   flight, and the list stays mounted with the previous results
 *   still in it: the app keeps its results state across a search,
 *   so a re-search never blanks the list. There is deliberately
 *   no loading state union and no content swap.
 * - Empty results (#287): before the first search the screen
 *   is the form and blank space — the app has no pre-search
 *   state, and none is invented here. But once the app reports
 *   a completed search (`hasSearched`) that returned zero
 *   results, the page renders the DS EmptyState ("No results" /
 *   "Try a different word or reference.", with `announce` so the
 *   result of the search action is announced as a polite status),
 *   consistent with the
 *   sibling Memorize pages (MyVersesPage's "No verses yet",
 *   MemorizeReviewPage's "Nothing due"): a fruitless search
 *   must give the user feedback, which the app's blank list
 *   did not. The empty state replaces the (empty) list only in
 *   that case — while a search is in flight the spinner is the
 *   feedback, and when the search failed the error alert is.
 * - Result rows are plain cards: reference (subheading), verse
 *   text (verse variant), and a small "Add to memorize list"
 *   button whose press is `onAddVerse(id)` — the store mutation
 *   stays app-side. A result the app marks `added` (#242) renders
 *   a disabled secondary "Added" button instead, mirroring the
 *   memorize web fix (memorize #56/PR #57): the confirmation is
 *   derived from app state, so it is correct on first render for
 *   verses already in the library and flips in place after a tap
 *   once the app re-renders with the flag set.
 *
 * Two layout notes:
 * - #188: the results list is the shared BoundedList, which owns
 *   the `flex: 1` bounding to the fixed shell, the same geometry
 *   the app's list uses inside the non-scrolling container.
 * - The app passes `style={{ flex: 1 }}` to the field itself; here
 *   the search row is a FieldRow and the field takes the row's
 *   remaining width through SearchField's `grow` prop — the
 *   layout is the app's (the field takes the remaining width, the
 *   button its natural width). No lineHeight is set on any glyph
 *   or text in this file (#162).
 *
 * No render slot, by audit (the cook-log lesson, applied before
 * the fact): the app screen renders no app-owned content inside
 * itself — no forms beyond the search field, no custom row
 * content; a result is plain verse data ({id, reference, text} —
 * the app Verse type's book/chapter fields are not rendered by
 * this screen and do not cross the boundary), and the one row
 * action is a bare mutation intent. Every action is therefore a
 * pure callback, which is the honest contract for this view.
 */

/** One search result's view-model: the verse's id, its reference
 * line, and its full text, as the app's data source returns them. */
export type VerseSearchPageItem = {
  id: string;
  reference: string;
  text: string;
  /** The verse is already in the app's memorize list (#242):
   * the row renders the disabled "Added" confirmation instead of
   * the active Add button. Optional — omitted means not added. */
  added?: boolean;
};

export type VerseSearchPageProps = {
  /** The query text, held by the app (it runs the search). */
  query: string;
  /** Reports each edit to the query field so the app can update `query` — the app runs the search it drives. */
  onQueryChange: (value: string) => void;
  /** Run the search: fired by the field's submit-editing signal
   * and by the Search button alike, mirroring the app, where both
   * invoke the one search routine. */
  onSearch: () => void;
  /** A search is in flight: the spinner renders above the list
   * and the Search button is disabled; the previous results stay
   * rendered. */
  isSearching: boolean;
  /** The app is searching its built-in demo set (no API key): the
   * info notice renders above the search row. */
  usingDemo: boolean;
  /** The last search's failure message, composed by the app;
   * null renders no error alert. */
  errorMessage: string | null;
  /** Results of the last completed search, in the app's order. */
  results: VerseSearchPageItem[];
  /** A search has been run at least once (#287): when true, an
   * empty, non-searching, error-free result set renders the
   * no-results empty state instead of blank space. Optional —
   * omitted means no search has run yet (the pre-search state),
   * which renders no empty state. */
  hasSearched?: boolean;
  /** Row action: add this verse to the app's memorize list. */
  onAddVerse: (verseId: string) => void;
};

function VerseResultRow({
  item,
  onAddPress,
}: {
  item: VerseSearchPageItem;
  onAddPress: () => void;
}) {
  return (
    <Card>
      <Text variant="subheading">{item.reference}</Text>
      <Text variant="verse">{item.text}</Text>
      {item.added ? (
        <Button size="sm" variant="secondary" disabled>
          Added
        </Button>
      ) : (
        <Button size="sm" onPress={onAddPress}>
          Add to memorize list
        </Button>
      )}
    </Card>
  );
}

/**
 * Full-page verse search view: the heading, the demo notice, the
 * search row, the error and busy indicators, and the results list
 * in the app's fixed shell. Controlled — see the file header for
 * the contract and the screen inventory it mirrors.
 */
export function VerseSearchPage({
  query,
  onQueryChange,
  onSearch,
  isSearching,
  usingDemo,
  errorMessage,
  results,
  hasSearched,
  onAddVerse,
}: VerseSearchPageProps) {
  return (
    <ScreenContainer>
      <Text variant="heading">Search verses</Text>
      {usingDemo ? (
        <Alert severity="info">
          Searching the built-in demo set. Add a gospel-engine API key in Settings for
          full-library search.
        </Alert>
      ) : null}
      <FieldRow>
        <SearchField
          value={query}
          onChangeText={onQueryChange}
          placeholder={
            usingDemo ? "e.g. Ether 12:27 or “weakness”" : "e.g. Ether 12:27 or “charity”"
          }
          onSubmitEditing={onSearch}
          grow
        />
        <Button onPress={onSearch} disabled={isSearching || query.trim() === ""}>
          Search
        </Button>
      </FieldRow>
      {errorMessage ? (
        <Alert severity="error" actions={[{ label: "Retry", onPress: onSearch }]}>
          {errorMessage}
        </Alert>
      ) : null}
      {isSearching ? <Spinner label="Loading" /> : null}
      {hasSearched && !isSearching && !errorMessage && results.length === 0 ? (
        <EmptyState
          title="No results"
          body="Try a different word or reference."
          actionLabel="Clear search"
          onAction={() => {
            onQueryChange("");
          }}
        />
      ) : (
        <BoundedList
          data={results}
          keyExtractor={(verse) => verse.id}
          renderItem={({ item }) => (
            <VerseResultRow
              item={item}
              onAddPress={() => {
                onAddVerse(item.id);
              }}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}
