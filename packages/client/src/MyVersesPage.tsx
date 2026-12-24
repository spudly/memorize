import { Badge, Button, ButtonRow, Card, Col, LoadingCardRow, ScreenContainer, Text } from "@spudly/ui/widgets";

import { BoundedList } from "./BoundedList";
import { EmptyState } from "./EmptyState";
import { LoadingScope } from "./LoadingScope";

/**
 * MyVersesPage (#49): Memorize's "My verses" screen as a
 * controlled @spudly/ui page component, ported alongside
 * VerseSearchPage in the same #49 slot (the plan's "home / verse
 * search" item covers the app's two list screens; the passage
 * view the #44 demo imagined does not exist in the app). The app
 * keeps all state and business logic — the memorize store, the
 * drill navigation, the remove mutation — and drives this view
 * entirely through props. Nothing here imports an app package.
 *
 * Placement: migrated from @spudly/ui under memorize #184
 * (DS #1137 copy-then-fix migration) into this single copy
 * in @emindray/client (memorize #190 — the shared package
 * both hosts depend on). VersesScreen (app) and VersesTab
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
 *   carries no `icon` prop (the DS icon registry is likewise
 *   internal — see that file's header), so the DS original's
 *   decorative `icon="recipes"` on the no-verses state is
 *   dropped here; its title, body, and Search action are
 *   unchanged.
 * - `LoadingScope` (DS `src/contexts/`): a context internal
 *   to the DS, not exported from @spudly/ui's root; in this
 *   host it is consumed only by this page, so it is copied
 *   with the page as `./LoadingScope`.
 * - Widgets (`Badge`, `Button`, `ButtonRow`, `Card`, `Col`,
 *   `LoadingCardRow`, `ScreenContainer`, `Text`): genuinely
 *   reused by every DS page — they stay in the DS behind
 *   the @spudly/ui widget export.
 *
 * Shell adaptation (mirroring memorize #189/#191/#192): the
 * DS original wraps its content in BigFooterShell and takes
 * `footer` / `header` data props, but @spudly/ui 17.2.0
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
 * Which screen this is: the app's Verses tab (VersesScreen in
 * spudly/memorize packages/app) — the app's home screen, its
 * default tab. The app chrome (its "Memorize" title and the tab
 * bar) stays app-side, like the Meals hub chrome in Wave A; the
 * screen's own heading ("My verses") renders here.
 *
 * The composition mirrors the app screen exactly, inside the
 * same shell the app renders it in (the default ScreenContainer
 * with scrolling off, whose padding and section gap the screen's
 * fragment relies on):
 * - The empty branch replaces the list: with no verses the
 *   screen is the heading and the app's empty state, title and
 *   body verbatim ("No verses yet" / "Find one in the Search tab
 *   to get started."). The branch keys off the list being empty,
 *   as the app's does.
 * - Loading (#874, following the #278 pattern): while
 *   `loading`, the heading stays and the list region renders
 *   skeleton rows — exactly 3 LoadingCardRows inside a
 *   LoadingScope — instead of the empty state or the list.
 *   The app used to gate on store readiness before any tab
 *   renders; with this state it can mount the page and let
 *   the skeleton carry the wait. There is still deliberately
 *   no spinner and no state union: `loading` is an optional
 *   prop, and hosts that never pass it render exactly as
 *   before.
 * - Rows are plain cards: reference (subheading), a status
 *   badge, the verse text (verse variant), an optional next
 *   review line (hint), and a Drill / Remove button pair. The
 *   badge's text is the status itself, as the app renders it;
 *   its tone follows the app's rule (memorized is mastery —
 *   the accent treatment the brief reserves for mastery, #850;
 *   learning is info) — presentation the view owns, driven by
 *   the status value.
 * - The next-review line crosses the boundary pre-composed
 *   (`nextReviewLabel`): the app formats the stored timestamp
 *   with a locale date format, and locale formatting is the
 *   app's business, exactly as a meal plan's meta line crosses
 *   pre-composed in MealPlansPage. Absent means the verse has no
 *   review scheduled and no line renders.
 * - The row's two controls split on #248's navigation rule:
 *   Drill navigates (the app swaps in its drill screen), so it
 *   is a link — each item carries its pre-composed `drillHref`
 *   and the Drill control renders in Button's href form.
 *   Remove is a bare intent by id, `onRemoveVerse(id)` (the
 *   app's store mutation stays app-side).
 * - Host contract for `drillHref` (#425, decided by Stephen
 *   2026-11-05): the HOST owns a canonical drill destination
 *   for every verse — a host in Memorize's position creates
 *   one rather than expecting a callback form. On web that is
 *   a `/drill/:id` path the host parses on load; on native
 *   that is a `<scheme>://drill/<id>` deep link (Memorize:
 *   `emindray://drill/<id>`) the host handles. There is NO
 *   callback form of the Drill control: a drill destination
 *   is a canonical destination, so the #248 dynamic-
 *   destination exemption does not apply, and a host must not
 *   pass an href its own routing ignores — following the link
 *   must land on that verse's drill in that host.
 *
 * #188: the list is the shared BoundedList, bounded to the
 * fixed shell with `flex: 1` (owned by BoundedList, #119), the
 * same geometry the app's list uses inside the non-scrolling
 * container.
 *
 * No render slot, by audit (the cook-log lesson, applied before
 * the fact): the app screen renders no app-owned content inside
 * itself — a row is verse data plus a status and a pre-composed
 * date line. The row's controls are a link and a callback per
 * #248's rule, which is the honest contract for this view.
 */

/** A verse's memorization status, mirroring the app's status
 * values — the view renders it as the badge text and derives the
 * badge tone from it. */
export type MyVersesPageStatus = "learning" | "memorized";

/** One row's view-model: the verse on the app's memorize list,
 * with its status and, when a review is scheduled, the app's
 * pre-composed next-review line. */
export type MyVersesPageItem = {
  id: string;
  /** The drill destination for this verse (#248's navigation
   * rule: starting the drill navigates, so it is a link): the
   * host composes it from the verse id, and the destination
   * must be one the host itself routes — web hosts parse
   * `/drill/:id` on load, native hosts handle their scheme's
   * `drill/<id>` deep link (#425). The row's Drill control
   * renders as a link carrying this href. */
  drillHref: string;
  reference: string;
  text: string;
  status: MyVersesPageStatus;
  nextReviewLabel?: string;
};

export type MyVersesPageProps = {
  /** The app's memorize list, in the app's order. */
  verses: MyVersesPageItem[];
  /** Loading state (#874): the list region renders skeleton
   * rows (see the header's loading note) and neither the
   * verses nor the empty state render. */
  loading?: boolean;
  /** Row action: remove this verse from the app's list. */
  onRemoveVerse: (verseId: string) => void;
  /** Optional empty-state recovery link (#856): the host's search
   * destination (host owns the destination, the drillHref rule
   * #425), rendered as the no-verses EmptyState's link-form action
   * ("Search verses") when supplied. Optional — a host that
   * supplies nothing renders the empty state exactly as before. */
  searchHref?: string;
};

function MyVerseRow({
  item,
  onRemovePress,
}: {
  item: MyVersesPageItem;
  onRemovePress: () => void;
}) {
  return (
    <Card>
      <Text variant="subheading">{item.reference}</Text>
      <Badge tone={item.status === "memorized" ? "mastery" : "info"}>{item.status}</Badge>
      <Text variant="verse">{item.text}</Text>
      {item.nextReviewLabel ? <Text variant="hint">{item.nextReviewLabel}</Text> : null}
      <ButtonRow>
        <Button size="sm" href={item.drillHref}>
          Drill
        </Button>
        <Button size="sm" variant="secondary" onPress={onRemovePress}>
          Remove
        </Button>
      </ButtonRow>
    </Card>
  );
}

/**
 * Full-page My verses view: the heading and either the app's
 * empty state or the verse list, in the app's fixed shell.
 * Controlled — see the file header for the contract and the
 * screen inventory it mirrors.
 */
// The dummy skeleton rows for the loading list (#874):
// exactly 3, from a frozen module-level constant — never
// generated per render (the CheckboxSelectList convention).
const LOADING_ROW_KEYS = ["loading-1", "loading-2", "loading-3"] as const;

export function MyVersesPage({
  verses,
  onRemoveVerse,
  searchHref,
  loading = false,
}: MyVersesPageProps) {
  return (
    <ScreenContainer>
      <Text variant="heading">My verses</Text>
      {loading ? (
        <LoadingScope active>
          <Col>
            {LOADING_ROW_KEYS.map((key) => (
              <LoadingCardRow key={key} />
            ))}
          </Col>
        </LoadingScope>
      ) : verses.length === 0 ? (
        <EmptyState
          title="No verses yet"
          body="Find one in the Search tab to get started."
          {...(searchHref ? { actionLabel: "Search verses", actionHref: searchHref } : {})}
        />
      ) : (
        <BoundedList
          data={verses}
          keyExtractor={(verse) => verse.id}
          renderItem={({ item }) => (
            <MyVerseRow
              item={item}
              onRemovePress={() => {
                onRemoveVerse(item.id);
              }}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}
