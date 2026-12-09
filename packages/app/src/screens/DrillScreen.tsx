import { useEffect, useMemo, useRef, useState, type FC } from "react";
import { MemorizationSessionPage } from "@emindray/client/MemorizationSessionPage";
import { useLingui } from "@lingui/react";
import {
  BLANK_FRACTIONS,
  blankedIndices,
  gradeRound,
  tokenize,
  type MemorizeStore,
} from "@emindray/client";

import {
  finishDrill,
  isFinalRound,
  persistDrillProgress,
  retryFeedback,
  toSessionWords,
} from "./drillViewModel";

type Props = {
  /** The memorize store holding the verse library and its actions. */
  store: MemorizeStore;
  /** The id of the verse to drill. */
  verseId: string;
  /** Callback invoked to navigate back from the drill. */
  onBack: () => void;
};

/**
 * The memorization session screen (#49): the session engine stays
 * here and in @emindray/client — tokenizing, blank selection,
 * grading, peek counting, round advancement, and persistence —
 * and the rendered surface is the shared
 * MemorizationSessionPage in @emindray/client (migrated from
 * @spudly/ui under memorize #181; consolidated there under
 * memorize #190), driven entirely through props (see
 * drillViewModel). Finishing
 * the final round completes the drill and navigates back, so the
 * view has no "complete" state; a missing verse is the page's
 * not-found branch.
 */
const DrillScreen: FC<Props> = ({ store, verseId, onBack }) => {
  const { i18n } = useLingui();
  const entry = store.getState().data.verses.find((v) => v.verse.id === verseId);
  const [round, setRound] = useState(entry?.drillRound ?? 0);
  const [peeks, setPeeks] = useState(entry?.drillPeeks ?? 0);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [message, setMessage] = useState<string | null>(null);
  // Whether this screen is still mounted: leaving via the tabs
  // unmounts it, and a save that resolves afterwards must not
  // navigate (see finishDrill in drillViewModel).
  const activeRef = useRef(true);
  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  const verseText = entry?.verse.text ?? "";
  const words = useMemo(() => tokenize(verseText), [verseText]);
  const blanks = useMemo(
    () => blankedIndices(words.length, round, verseId),
    [words.length, round, verseId],
  );

  if (!entry) {
    return <MemorizationSessionPage state="not-found" onBack={onBack} />;
  }

  const saveProgress = async (forRound: number, forPeeks: number): Promise<void> => {
    await persistDrillProgress(
      () => store.actions.setDrillProgress(verseId, forRound, forPeeks),
      () => {
        setMessage(
          i18n._({
            id: "drill.progressSaveFailed",
            message: "Couldn't save your progress — it isn't saved yet if you leave now.",
          }),
        );
      },
    );
  };

  const peek = async (index: number): Promise<void> => {
    if (revealed.has(index)) {
      return;
    }
    const nextRevealed = new Set(revealed);
    nextRevealed.add(index);
    setRevealed(nextRevealed);
    const nextPeeks = peeks + 1;
    setPeeks(nextPeeks);
    await saveProgress(round, nextPeeks);
  };

  const nextRound = async (): Promise<void> => {
    if (gradeRound(blanks.size, peeks) === "retry") {
      setMessage(retryFeedback(peeks, blanks.size));
      return;
    }
    if (round + 1 >= BLANK_FRACTIONS.length) {
      await finishDrill({
        complete: () => store.actions.completeDrill(verseId),
        isActive: () => activeRef.current,
        onBack,
        onSaveError: () => {
          setMessage(
            i18n._({
              id: "drill.finishSaveFailed",
              message: "Couldn't save finishing the drill. Try again before leaving.",
            }),
          );
        },
      });
      return;
    }
    const next = round + 1;
    setRound(next);
    setPeeks(0);
    setRevealed(new Set());
    setMessage(null);
    await saveProgress(next, 0);
  };

  return (
    <MemorizationSessionPage
      state="ready"
      reference={entry.verse.reference}
      roundIndex={round}
      roundCount={BLANK_FRACTIONS.length}
      words={toSessionWords(words, blanks, revealed)}
      feedback={message}
      isFinalRound={isFinalRound(round, BLANK_FRACTIONS.length)}
      onBack={onBack}
      onBlankReveal={(index) => {
        peek(index).catch(() => {
          // peek's saves surface failures through the session
          // message (persistDrillProgress); no further channel.
        });
      }}
      onAdvance={() => {
        nextRound().catch(() => {
          // nextRound's saves surface failures through the session
          // message (persistDrillProgress / finishDrill).
        });
      }}
    />
  );
};

export default DrillScreen;
