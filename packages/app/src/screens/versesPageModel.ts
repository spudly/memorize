import type { MyVersesPageItem } from "@emindray/client/MyVersesPage";
import type { MemorizedVerse } from "@emindray/types";

import { i18n } from "../locales/i18n";

/**
 * Compose one store entry into MyVersesPage's row view-model (#49): only id, reference,
 * text, and status cross the boundary (status is the badge text; its tone derives from
 * it). The Drill control is a link (#248 / DS #425): the row carries the pre-composed
 * `drillHref` — this host's `emindray://drill/<id>` deep link, which App handles; there
 * is no callback form. The next-review line crosses pre-composed with the app's locale
 * date format (the page renders it verbatim); no scheduled review means the key is
 * absent, so no line renders.
 */
export function toMyVersesPageItem(entry: MemorizedVerse): MyVersesPageItem {
  return {
    id: entry.verse.id,
    drillHref: `emindray://drill/${encodeURIComponent(entry.verse.id)}`,
    reference: entry.verse.reference,
    text: entry.verse.text,
    status: entry.status,
    ...(entry.nextReviewAt
      ? {
          nextReviewLabel: i18n._({
            id: "verses.nextReview",
            message: "Next review: {date}",
            values: { date: new Date(entry.nextReviewAt).toLocaleDateString(i18n.locale) },
          }),
        }
      : {}),
  };
}

/** Compose the app's memorize list, in the app's order. */
export function toMyVersesPageItems(entries: readonly MemorizedVerse[]): MyVersesPageItem[] {
  return entries.map(toMyVersesPageItem);
}
