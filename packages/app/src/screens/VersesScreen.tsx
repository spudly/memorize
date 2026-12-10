import type { FC } from "react";
import { MyVersesPage } from "@emindray/client/MyVersesPage";
import type { MemorizeStore } from "@emindray/client";

import { toMyVersesPageItems } from "./versesPageModel";

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
};

/**
 * "My verses" tab — a thin host over the MyVersesPage in
 * @emindray/client (migrated from @spudly/ui, #184).
 * All state and business logic stay app-side: the memorize store
 * and the remove mutation. Drill navigation is NOT a callback:
 * each row carries its canonical `emindray://drill/<id>` href
 * (see versesPageModel) and App handles that deep link. There is
 * no loading state here — App gates on store readiness before
 * any tab renders.
 */
const VersesScreen: FC<Props> = ({ store }) => {
  const { verses } = store.getState().data;

  return (
    <MyVersesPage
      verses={toMyVersesPageItems(verses)}
      onRemoveVerse={(id) => {
        store.actions.removeVerse(id).catch(() => {
          // The removal is applied in memory before persistence
          // and this surface has no error channel for a failed save.
        });
      }}
    />
  );
};

export default VersesScreen;
