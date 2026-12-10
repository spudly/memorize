import { dueVerses, type MemorizeStore } from "@emindray/client";
import type { MemorizeReviewPageVerse } from "@emindray/client/MemorizeReviewPage";

/**
 * Compose the review page's due list from the store: the
 * spaced-repetition due computation stays app-side, and only the
 * fields the page renders cross the boundary as view-models.
 */
export function toReviewPageVerses(store: MemorizeStore, now: Date): MemorizeReviewPageVerse[] {
  return dueVerses(store.getState().data.verses, now).map((item) => ({
    id: item.verse.id,
    reference: item.verse.reference,
    text: item.verse.text,
  }));
}

/**
 * The full prop set ReviewScreen hands MemorizeReviewPage: the due
 * list plus the two outcome callbacks, each recording the app's
 * corresponding review outcome against the reported verse id.
 * The screen renders nothing of its own beyond the page.
 */
export function reviewPageProps(store: MemorizeStore, now: Date) {
  return {
    verses: toReviewPageVerses(store, now),
    onRememberedPress: (verseId: string): void => {
      store.actions.recordReview(verseId, "remembered").catch(() => {
        // The outcome is applied in memory before persistence and
        // this surface has no error channel for a failed save.
      });
    },
    onForgotPress: (verseId: string): void => {
      store.actions.recordReview(verseId, "forgot").catch(() => {
        // Same as onRememberedPress: no error channel here.
      });
    },
  };
}
