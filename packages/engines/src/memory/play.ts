// What happens when: the look at the start, turning cards, comparing them, hints. Every
// answer is reported here, once.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { TURN } from './Card.tsx';
import type { MemoryCard } from './logic.ts';
import { adviceFor, askForHelp, canTurn, closeCards, compare, EMPTY_TABLE, exchangeShadows, turnOver, type Advice, type Outcome, type Table } from './table.ts';

/* All of these are milliseconds at normal speed. */
/** The cards arrive on the table. */
const ARRIVE = 900;
/** Two different cards lie open. A child who is faster just goes on. */
const COMPARE = 2600;
/** On a small screen an open card comes closer. Then it lies down again, because it hides its neighbours. */
const CLOSE = 1800;
/** The answer shows itself. */
const SHOW = 2200;
/** The glass looks at one card at the start. More cards take longer, but not one by one. */
const lookAt = (cards: number) => Math.max(330, 700 - 16 * cards);

interface Situation {
  /** As they were dealt, apart from shadows that turned out to be the same. */
  cards: readonly MemoryCard[];
  table: Table;
  /** Before the game begins: which card the glass looks at, or -1 while the cards arrive. */
  looking: number | null;
  /** All cards move one after the other, beginning with this one. */
  wave: number | null;
  /** The open cards are looked at from close by. */
  isClose: boolean;
  /** The pair that has shown itself for the current hint. */
  shown: string | null;
}

interface PlayOptions {
  dealt: readonly MemoryCard[];
  peek: boolean;
  env: Pick<StageEnv, 'paused' | 'reveal' | 'hint' | 'speed'>;
  api: Pick<StageApi, 'attempt' | 'sfx'>;
  /** Two cards that lie open show things with the same shadow. */
  looksAlike(one: MemoryCard, other: MemoryCard): boolean;
  /** The game has something to say or to show. The rules do not know how. */
  on: {
    look(): void;
    begin(): void;
    turn(card: MemoryCard): void;
    /** Somebody touches a card that lies open in its place. */
    again(card: MemoryCard): void;
    compare(cards: readonly MemoryCard[], outcome: Outcome): void;
    /** All pairs are found. */
    over(): void;
    help(level: number, advice: Advice): void;
  };
}

export function usePlay({ dealt, peek, env, api, looksAlike, on }: PlayOptions) {
  const [situation, setSituation] = useState<Situation>({ cards: dealt, table: EMPTY_TABLE, looking: peek ? -1 : null, wave: null, isClose: false, shown: null });
  // Two taps, or a tap and a timer, can come before React has rendered. They must not both see the same table.
  const latest = useRef(situation);
  const go = (next: Partial<Situation>) => {
    latest.current = { ...latest.current, ...next };
    setSituation(latest.current);
  };
  const isActive = !env.paused && !env.reveal;

  const finishTry = () => {
    let { table, cards } = latest.current;
    const [first, second] = table.open;
    const isStranger = second && !table.isCompared && first.face !== second.face && first.resourceId !== second.resourceId;
    if (isStranger && looksAlike(first, second)) ({ table, cards } = exchangeShadows(table, cards));
    const result = compare(table);
    if (!result) return;
    const isOver = result.table.found.length * 2 === cards.length;
    // The joy about the last pair spreads from there.
    go({ cards, table: result.table, wave: isOver ? cards.indexOf(table.open[1]) : null, shown: result.table.help ? latest.current.shown : null });
    const { resourceId } = table.open[0];
    if (result.outcome !== 'explored') api.attempt({ question: resourceId, correct: result.outcome === 'pair', resourceId });
    on.compare(table.open, result.outcome);
    if (isOver) on.over();
  };
  /** The look is over. Whoever touches a card keeps it open and begins with it. */
  const begin = (first?: MemoryCard) => {
    const { looking, table, cards } = latest.current;
    if (!isActive || looking === null) return;
    api.sfx('whoosh');
    go({ looking: null, wave: first ? cards.indexOf(first) : 0, isClose: true, table: first ? turnOver(table, first) : table });
    if (first) on.turn(first);
    else on.begin();
  };
  const turn = ({ key }: MemoryCard) => {
    if (!isActive) return;
    const { cards, table, looking, isClose } = latest.current;
    const card = cards.find((other) => other.key === key)!;
    if (looking !== null) return begin(card);
    if (!canTurn(table, card)) {
      const isOpen = table.open.includes(card);
      // Whoever has seen enough of two different cards sends them back to their places.
      if (isOpen && isClose) return table.isCompared ? go({ isClose: false }) : undefined;
      if (isOpen) go({ isClose: true });
      return on.again(card);
    }
    // Fast children do not wait until the cards have turned.
    finishTry();
    api.sfx('flip');
    go({ table: turnOver(latest.current.table, card), wave: null, isClose: true });
    on.turn(card);
  };

  const { cards, table, looking, wave, isClose, shown } = situation;
  const advice = looking === null ? adviceFor(table, cards) : null;
  /** The answer shows itself, unless two cards are being compared. */
  const isShowing = table.help?.level === 2 && table.open.length < 2 && advice !== null && advice.resourceId !== shown;

  const announceLook = useEffectEvent(on.look);
  useEffect(() => {
    if (peek) announceLook();
  }, [peek]);
  const help = useEffectEvent((level: number) => {
    finishTry();
    const { cards } = latest.current;
    go({ table: askForHelp(latest.current.table, cards, level), wave: null, shown: null });
    const advice = adviceFor(latest.current.table, cards);
    if (advice) on.help(level, advice);
  });
  useEffect(() => {
    // Before the game begins everything is open anyway.
    if (env.hint > 0 && looking === null) help(env.hint);
  }, [env.hint, looking]);

  const after = (ms: number) => (isActive ? ms / env.speed : null);
  useLater(() => (looking! + 1 < cards.length ? go({ looking: looking! + 1 }) : begin()), looking === null ? null : after(looking < 0 ? ARRIVE : lookAt(cards.length)), looking);
  useLater(() => go({ isClose: false }), isClose && table.open.length === 1 ? after(CLOSE) : null, table.open);
  useLater(finishTry, table.open.length === 2 && !table.isCompared ? after(TURN) : null, table.open);
  useLater(() => {
    api.sfx('flip');
    go({ table: closeCards(latest.current.table), wave: null });
  }, table.isCompared ? after(COMPARE) : null, table.open);
  useLater(() => go({ shown: advice!.resourceId, wave: null }), isShowing ? after(SHOW) : null, advice?.resourceId);

  return { cards, table, looking, wave, isClose, advice, isShowing, turn, begin };
}

/**
 * The solution points at one pair after the other, for everybody who cannot read their numbers
 * yet. It says which one, beginning with 0. The player shows the solution for seven seconds.
 */
export function useTour(isOn: boolean, pairs: number, speed: number): number {
  const [step, setStep] = useState(-1);
  // At first all the cards turn over.
  const start = 1000 / speed;
  useLater(() => setStep(step + 1), isOn && step < pairs ? (step < 0 ? start : Math.min(900, (6700 - start) / pairs)) : null, step);
  return step;
}

/** Does something after a while. Null stops the clock, and another moment starts it again. */
function useLater(what: () => void, ms: number | null, moment: unknown) {
  const run = useEffectEvent(what);
  useEffect(() => {
    if (ms === null) return;
    const timer = setTimeout(run, ms);
    return () => clearTimeout(timer);
  }, [ms, moment]);
}
