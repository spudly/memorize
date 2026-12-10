import { useState, type FC } from "react";
import {
  MemorizeReviewPage,
  type MemorizeReviewPageVerse,
} from "@emindray/client/MemorizeReviewPage";
import { dueVerses, type MemorizeStore } from "@emindray/client";

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
};

/**
 * Review tab host (#96): the spaced-repetition logic — computing
 * due verses and recording outcomes — stays app-side and the
 * MemorizeReviewPage in @emindray/client (migrated from
 * @spudly/ui, #182) renders the heading, rows, and nothing-due
 * empty state from the view-models.
 */
const ReviewTab: FC<Props> = ({ store }) => {
  const [now] = useState(() => new Date());
  const verses: MemorizeReviewPageVerse[] = dueVerses(store.getState().data.verses, now).map(
    (item) => ({
      id: item.verse.id,
      reference: item.verse.reference,
      text: item.verse.text,
    }),
  );

  return (
    <MemorizeReviewPage
      verses={verses}
      onRememberedPress={(verseId) => {
        store.actions.recordReview(verseId, "remembered").catch(() => {
          // The outcome is applied in memory before persistence and
          // this surface has no error channel for a failed save.
        });
      }}
      onForgotPress={(verseId) => {
        store.actions.recordReview(verseId, "forgot").catch(() => {
          // Same as onRememberedPress: no error channel here.
        });
      }}
    />
  );
};

export default ReviewTab;
