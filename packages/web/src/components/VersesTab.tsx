import type { FC } from "react";
import { MyVersesPage, type MyVersesPageItem } from "@emindray/client/MyVersesPage";
import type { MemorizeStore } from "@emindray/client";
import { useLingui } from "@lingui/react";

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
};

/**
 * "My verses" tab — a thin host over the MyVersesPage in
 * @emindray/client (migrated from @spudly/ui, #184). The
 * store and the remove mutation stay app-side. Drill navigation is NOT
 * a callback: each row carries its canonical `/drill/<id>` href (DS
 * #425) and App parses that route on load and opens the drill session
 * for the verse. The next-review line crosses pre-composed with the
 * app's locale date format; no scheduled review means the key is
 * absent, so no line renders (the page's contract).
 */
const VersesTab: FC<Props> = ({ store }) => {
  const { i18n } = useLingui();
  const { verses } = store.getState().data;

  const items: MyVersesPageItem[] = verses.map((entry) => ({
    id: entry.verse.id,
    drillHref: `/drill/${encodeURIComponent(entry.verse.id)}`,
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
  }));

  return (
    <MyVersesPage
      verses={items}
      onRemoveVerse={(id) => {
        store.actions.removeVerse(id).catch(() => {
          // The removal is applied in memory before persistence
          // and this surface has no error channel for a failed save.
        });
      }}
    />
  );
};

export default VersesTab;
