import { useState, type FC } from "react";
import { MemorizeReviewPage } from "@spudly/ui";
import type { MemorizeStore } from "@emindray/client";

import { reviewPageProps } from "./reviewPageModel";

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
};

/**
 * Review tab host (#49): a thin host over the DS
 * MemorizeReviewPage — the due computation and the outcome
 * recording stay app-side in reviewPageModel, and the page is
 * driven entirely through its props. Store readiness is gated in
 * App, above this screen, so there is no loading state here.
 */
const ReviewScreen: FC<Props> = ({ store }) => {
  const [now] = useState(() => new Date());

  return <MemorizeReviewPage {...reviewPageProps(store, now)} />;
};

export default ReviewScreen;
