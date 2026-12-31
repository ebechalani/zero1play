import { useRef, useState, type CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { fitGrid, useMarks, usePress, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Fraction } from './amounts.ts';
import type { FractionsConfig } from './logic.ts';
import { Frac } from './Numbers.tsx';
import { Paints } from './Paints.tsx';
import { rightCards, type SameRound } from './rounds.ts';
import { VIEW } from './shapes.ts';
import { S } from './strings.ts';
import { useSaidEnding, useSaidTask } from './useRound.ts';
import { Whole } from './Whole.tsx';
import { fractionWords } from './words.ts';

const GAP = 14;

/** Finds the two cards with the same amount, or the card with the most. */
export function SameStage({ round, env, api }: StageProps<FractionsConfig, SameRound>) {
  const { t, spoken } = useLocale();
  const { cards, ask, look, taste, isBare } = round;
  const right = rightCards(round);
  const [picked, setPicked] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [isSolved, setSolved] = useState(false);
  const marks = useMarks(env.speed);
  const isOver = isSolved || env.reveal;
  const hasPictures = !isBare || env.hint > 0 || misses > 1 || isOver;
  const title = t(ask === 'same' ? S.sameTitle : S.moreTitle);

  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const grid = fitGrid({ count: cards.length, width: size.width - 8, height: size.height - 16, gap: GAP, aspect: isBare ? 1.5 : 1.62, max: Math.max(280, size.height * 0.62 * 1.6) });

  const [one, other] = right.map((i) => cards[i]);
  const answerIn = (say: typeof t) => (ask === 'same' ? say(S.sameAs, { one: fractionWords(say, one), other: fractionWords(say, other) }) : fractionWords(say, one));
  const sayTask = () => api.say(spoken(ask === 'same' ? S.sameTitle : S.moreTitle));
  useSaidTask(sayTask, env);
  useSaidEnding(isSolved, answerIn(t), () => api.say(answerIn(spoken)), env, api);
  const hear = usePress<HTMLButtonElement>(() => void sayTask());

  const choose = (card: number, element: HTMLElement) => {
    if (isOver || env.paused || stateOf(card) === 'away') return;
    if (ask === 'same' && picked === null) {
      setPicked(card);
      return api.sfx('pick');
    }
    if (picked === card) {
      setPicked(null);
      return api.sfx('drop');
    }
    const chosen = picked === null ? [card] : [picked, card];
    const correct = chosen.every((i) => right.includes(i));
    api.attempt({ question: ask, correct });
    setPicked(null);
    if (!correct) {
      setMisses(misses + 1);
      return chosen.forEach((i) => marks.flash(String(i), 'retry'));
    }
    setSolved(true);
    api.sparkle(element);
  };

  // The first hint leaves one card fewer, or brings the pictures. The second one shows the way. Of two cards none can go.
  const isShown = env.hint > (isBare || cards.length > 2 ? 1 : 0);
  const stranger = cards.findIndex((_, i) => !right.includes(i));
  const stateOf = (i: number) => {
    if (isOver) return right.includes(i) ? 'right' : 'away';
    if (marks.of(String(i)) === 'retry') return 'retry';
    if (picked === i) return 'picked';
    if (isShown && right.includes(i)) return 'calling';
    if (env.hint > 0 && !isBare && cards.length > 2 && i === stranger) return 'away';
    return 'idle';
  };
  return (
    <div className="fx fx-same" data-kind="same">
      <Paints />
      <button type="button" className="fx-goal fx-question" aria-label={title} {...hear}>
        {isOver && ask === 'same' ? (
          <span className="fx-equal" dir="ltr"><Frac {...one} /><i>=</i><Frac {...other} /></span>
        ) : (
          <>
            <Sign ask={ask} />
            <span className="fx-goal-words">{title}</span>
          </>
        )}
        <Icon name="sound" className="fx-goal-sound" />
      </button>
      <div ref={box} className="fx-cards-room">
        {grid.width > 0 && (
          <div className="fx-cards" dir="ltr" style={{ '--w': `${grid.width}px`, '--h': `${grid.height}px`, '--cols': grid.cols, gap: GAP } as CSSProperties}>
            {cards.map((card, i) => (
              <Card key={i} card={card} state={stateOf(i)} look={look} taste={taste} hasPicture={hasPictures} words={fractionWords(t, card)} onPress={(element) => choose(i, element)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface CardProps extends Pick<SameRound, 'look' | 'taste'> {
  card: Fraction;
  state: string;
  hasPicture: boolean;
  words: string;
  onPress(element: HTMLElement): void;
}

function Card({ card, state, look, taste, hasPicture, words, onPress }: CardProps) {
  const press = usePress<HTMLButtonElement>(onPress);
  const [width, height] = VIEW[look];
  return (
    <button type="button" className="fx-card" data-state={state} data-bare={!hasPicture || undefined} aria-label={words} aria-pressed={state === 'picked'} {...press}>
      <span className="fx-card-cap">
        {hasPicture && (
          <span className="fx-card-picture" style={{ aspectRatio: `${width} / ${height}` }} aria-hidden>
            {/* Always from the first part on, so that the amounts can be compared by looking. */}
            <Whole look={look} taste={taste} parts={card.below} isOn={(part) => part < card.above} label={words} />
          </span>
        )}
        <Frac {...card} />
      </span>
      {state === 'right' && <Icon name="check" className="fx-card-right" />}
    </button>
  );
}

/** The question without words: two that are equal, or the biggest of three. */
const Sign = ({ ask }: Pick<SameRound, 'ask'>) => (
  <svg className="fx-sign" viewBox="0 0 64 40" aria-hidden="true">
    {ask === 'same' ? (
      <>
        <circle cx="13" cy="20" r="11" fill="#cdb8ff" />
        <path d="M13 9a11 11 0 0 1 0 22Z" fill="#6938d9" />
        <path d="M28 16h8M28 24h8" stroke="#1e2a5a" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="51" cy="20" r="11" fill="#cdb8ff" />
        <path d="M51 9a11 11 0 0 1 0 22Z" fill="#6938d9" />
        <path d="M40 20h22" stroke="#fff" strokeWidth="2" />
      </>
    ) : (
      <>
        <rect x="6" y="24" width="12" height="13" rx="5" fill="#cdb8ff" />
        <rect x="26" y="4" width="13" height="33" rx="6" fill="#6938d9" />
        <rect x="47" y="16" width="12" height="21" rx="5" fill="#cdb8ff" />
      </>
    )}
  </svg>
);
