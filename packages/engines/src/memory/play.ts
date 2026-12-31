// What happens when: the look at the start, turning cards, comparing them, hints. Every
// answer is reported here, once.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { other, type Side } from '../kit/match/rules.ts';
import { TURN } from './Card.tsx';
import { useLater } from './later.ts';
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
  /** Whose turn it is. Null when somebody plays alone. */
  player: Side | null;
  /** Who has found which pair, when two play. */
  owners: Readonly<Record<string, Side>>;
  /** The keys of all cards that were turned over, one after the other. */
  turned: readonly string[];
}

const beginning = (cards: readonly MemoryCard[], peek: boolean, begins: Side | null): Situation => ({
  cards, table: EMPTY_TABLE, looking: peek ? -1 : null, wave: null, isClose: false, shown: null, player: begins, owners: {}, turned: [],
});

interface PlayOptions {
  dealt: readonly MemoryCard[];
  peek: boolean;
  /** Who has the first turn, when two play. */
  begins?: Side;
  /** The side that asks for hints. Without it: whoever has the turn. */
  child?: Side;
  /** Milliseconds that two cards need until they are compared, because there is something to hear. */
  listen?: number;
  env: Pick<StageEnv, 'paused' | 'reveal' | 'hint' | 'speed' | 'resource'>;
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
    /** Somebody touches a card who has to wait for the other one. */
    wait?(): void;
    /** All pairs are found. */
    over(): void;
    help(level: number, advice: Advice): void;
  };
}

export function usePlay({ dealt, peek, begins, child, listen = 0, env, api, looksAlike, on }: PlayOptions) {
  const [situation, setSituation] = useState(() => beginning(dealt, peek, begins ?? null));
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
    const { player, owners } = latest.current;
    if (player === null) {
      const known = env.resource(resourceId) ? { resourceId } : {};
      if (result.outcome !== 'explored') api.attempt({ question: resourceId, correct: result.outcome === 'pair', ...known });
    } else if (result.outcome === 'pair') go({ owners: { ...owners, [resourceId]: player } });
    // The hint was for this turn.
    else go({ player: other(player), table: { ...result.table, help: null } });
    on.compare(table.open, result.outcome);
    if (isOver) on.over();
  };
  /** The look is over. Whoever touches a card keeps it open and begins with it. */
  const begin = (first?: MemoryCard) => {
    const { looking, table, cards } = latest.current;
    if (!isActive || looking === null) return;
    api.sfx('whoosh');
    go({ looking: null, wave: first ? cards.indexOf(first) : 0, isClose: true, table: first ? turnOver(table, first) : table, turned: first ? [first.key] : [] });
    if (first) on.turn(first);
    else on.begin();
  };
  /** When two play, only the one who has the turn can turn a card. */
  const turn = ({ key }: MemoryCard, by = latest.current.player) => {
    if (!isActive) return;
    if (by !== latest.current.player) return on.wait?.();
    const { cards, table, looking, isClose } = latest.current;
    const card = cards.find((other) => other.key === key)!;
    if (looking !== null) return begin(card);
    if (!canTurn(table, card)) {
      const isOpen = table.open.includes(card);
      // Whoever comes next wants this card: both go back at once, and the next tap takes it. Not this one, because it may be the second tap of the other child.
      if (isOpen && table.isCompared && by !== null) return go({ table: closeCards(table), isClose: false });
      // Whoever has seen enough of two different cards sends them back to their places.
      if (isOpen && isClose && table.isCompared) return go({ isClose: false });
      // A second tap of the same finger is no question. Only sounds are asked for again and again.
      if (isOpen && isClose && card.face !== 'sound') return;
      if (isOpen) go({ isClose: true });
      return on.again(card);
    }
    // Fast children do not wait until the cards have turned.
    finishTry();
    // The second card was not the right one, so this tap came too late.
    if (by !== latest.current.player) return;
    api.sfx('flip');
    go({ table: turnOver(latest.current.table, card), wave: null, isClose: true, turned: [...latest.current.turned, key] });
    on.turn(card);
  };

  const { cards, table, looking, wave, isClose, shown, player, owners, turned } = situation;
  const advice = looking === null ? adviceFor(table, cards) : null;
  /** The answer shows itself, unless two cards are being compared. */
  const isShowing = table.help?.level === 2 && table.open.length < 2 && advice !== null && advice.resourceId !== shown;

  const announceLook = useEffectEvent(on.look);
  useEffect(() => {
    if (peek) announceLook();
  }, [peek]);
  const help = useEffectEvent((asked: number) => {
    finishTry();
    const { cards, table } = latest.current;
    // In a match somebody can ask as often as they like: first where to look, then for the pair.
    const level = player === null ? asked : table.help ? 2 : 1;
    go({ table: askForHelp(table, cards, level), wave: null, shown: null });
    const advice = adviceFor(latest.current.table, cards);
    if (advice) on.help(level, advice);
  });
  const answered = useRef(0);
  // Before the game begins everything is open anyway.
  const canHelp = looking === null && (player === null || child === undefined || player === child);
  useEffect(() => {
    if (env.hint <= answered.current || !canHelp) return;
    answered.current = env.hint;
    help(env.hint);
  }, [env.hint, canHelp]);

  const after = (ms: number) => (isActive ? ms / env.speed : null);
  useLater(() => (looking! + 1 < cards.length ? go({ looking: looking! + 1 }) : begin()), looking === null ? null : after(looking < 0 ? ARRIVE : lookAt(cards.length)), looking);
  useLater(() => go({ isClose: false }), isClose && table.open.length === 1 ? after(CLOSE) : null, table.open);
  useLater(finishTry, table.open.length === 2 && !table.isCompared ? after(TURN + listen) : null, table.open);
  useLater(() => {
    api.sfx('flip');
    go({ table: closeCards(latest.current.table), wave: null });
  }, table.isCompared ? after(COMPARE) : null, table.open);
  useLater(() => go({ shown: advice!.resourceId, wave: null }), isShowing ? after(SHOW) : null, advice?.resourceId);

  /** Everything from the beginning, with other cards in other places. */
  const restart = (cards: readonly MemoryCard[], begins: Side) => {
    answered.current = env.hint;
    go(beginning(cards, false, begins));
  };
  return { cards, table, looking, wave, isClose, advice, isShowing, player, owners, turned, turn, begin, restart };
}
export type Play = ReturnType<typeof usePlay>;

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
