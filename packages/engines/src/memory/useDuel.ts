// A memory for two: whose turn it is, who has found how many pairs, what the friend does, and the end.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createRng } from '@zero1/core';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { reportsOf, resultFor, seedFor, type Partner } from '../kit/match/match.ts';
import { other, type Outcome, type Side } from '../kit/match/rules.ts';
import { ENDING, S as MATCH } from '../kit/match/strings.ts';
import type { TableMatch } from '../kit/match/useMatch.ts';
import { chooseCard, remembered, shareAfter } from './friend.ts';
import { useLater } from './later.ts';
import type { MemoryCard, MemoryRound } from './logic.ts';
import type { Play } from './play.ts';
import { S } from './strings.ts';

/** Milliseconds. So long somebody at the table would think about a card. */
const PAUSE = [900, 1400] as const;
/** The last pair is seen before anybody says who has won. */
const LOOK = 1100;

/** How many pairs each side has. */
export const scoreOf = (owners: Readonly<Record<string, Side>>): readonly [number, number] => {
  const sides = Object.values(owners);
  return [sides.filter((side) => side === 0).length, sides.filter((side) => side === 1).length];
};
export const outcomeOf = ([zeros, ones]: readonly [number, number]): Exclude<Outcome, null> => (zeros === ones ? 'draw' : zeros > ones ? 0 : 1);

/** Who plays the other side. An activity keeps its `api` through all of its rounds, so the choice lasts as long as the activity. */
const CHOSEN = new WeakMap<StageApi, Partner>();
export function useOpponent(api: StageApi, usual: Partner): [Partner, (partner: Partner) => void] {
  const [partner, setPartner] = useState(() => CHOSEN.get(api) ?? usual);
  return [partner, (next) => { CHOSEN.set(api, next); setPartner(next); }];
}

interface DuelOptions {
  play: Play;
  dealt: readonly MemoryCard[];
  match: NonNullable<MemoryRound['match']>;
  child: Side;
  opponent: ReturnType<typeof useOpponent>;
  /** Milliseconds that the friend listens to a card before it goes on. */
  listen: number;
  /** Goes up when somebody has to wait. */
  nudge: number;
  /** The cards begin from the start again. */
  onRestart(): void;
  env: StageEnv;
  api: StageApi;
}

export interface Duel extends TableMatch {
  score: readonly [number, number];
}

export function useDuel({ play, dealt, match, child, opponent: [partner, setPartner], listen, nudge, onRestart, env, api }: DuelOptions): Duel {
  const { t, spoken } = useLocale();
  const [run, setRun] = useState(0);
  /** The run whose end was announced, and the one whose last word was heard. */
  const [shownRun, setShownRun] = useState(-1);
  const [heardRun, setHeardRun] = useState(-1);
  const [hasLeft, setHasLeft] = useState(false);
  /** Matches that the friend has won in this round. */
  const losses = useRef(0);

  const { cards, table, player, owners, turned } = play;
  const score = scoreOf(owners);
  const isOver = table.found.length * 2 === cards.length;
  const outcome = isOver ? outcomeOf(score) : null;
  const result = resultFor(outcome, child);
  const isShared = partner === 'beside';
  const isStill = env.paused || env.reveal;
  const turn = isOver ? null : player;
  const isFriendsTurn = turn !== null && !isShared && turn !== child;

  const friend = env.resource(env.friend)?.name ?? (env.friend === 'zero' ? MATCH.zero : MATCH.one);
  const nameOf = (side: Side) => (isShared ? [MATCH.zero, MATCH.one][side]! : side === child ? MATCH.me : friend);

  /* The friend waits until the cards of the last try are back in their places. */
  const seed = seedFor(match.seed, run, 0);
  const isChoosing = isFriendsTurn && !isStill && !table.isCompared && table.open.length < 2;
  const rngFor = (use: number) => createRng(seedFor(seed, use, turned.length));
  useLater(
    () => play.turn(chooseCard({ cards, table, known: remembered(turned, shareAfter(match.friend, losses.current), seed), rng: rngFor(1) }), other(child)),
    isChoosing ? (rngFor(2).int(...PAUSE) + (table.open.length > 0 ? listen : 0)) / env.speed : null,
    table,
  );

  const announceTurn = useEffectEvent((side: Side) => api.announce(t(S.turnOf, { name: t(nameOf(side)) })));
  useEffect(() => {
    if (turn !== null) announceTurn(turn);
  }, [turn]);

  /* The end: a look at the last pair, the report, and a kind word. */
  const isEnded = outcome !== null && shownRun === run;
  const endingText = (say: typeof t) => {
    if (result === null) return '';
    const kind = result === 'draw' ? 'draw' : isShared ? 'beside' : result;
    return say(kind === 'won' ? S.won : ENDING[kind], { name: say(nameOf(outcome === 0 || outcome === 1 ? outcome : child)) });
  };
  // The ending says how it went. One sound is enough for the three questions, and none after a lost match.
  const report = () => {
    // The match is played. However few tries a teacher allows, nobody has to be shown an answer after a draw.
    api.markSolved();
    reportsOf(result!, partner).forEach((question, i) => api.attempt({ ...question, quiet: i > 0 || result === 'lost' }));
  };
  useLater(
    () => {
      setShownRun(run);
      // A lost match only counts when the child does not play it again.
      if (result === 'lost' && !isShared) losses.current++;
      else report();
      api.announce(endingText(t));
    },
    outcome !== null && shownRun !== run && !isStill ? LOOK / env.speed : null,
    run,
  );
  const isChoice = isEnded && result === 'lost' && !isShared;
  /* A menu can cut the last word off. It is said again then, and a question is always asked again. */
  const say = useEffectEvent(() => heard(api.say(endingText(spoken)), env.speed));
  const isAsking = isChoice ? !hasLeft : isEnded && heardRun !== run;
  const isTelling = isAsking && !env.held;
  useEffect(() => {
    if (!isTelling) return;
    let isNewest = true;
    void say().then(() => isNewest && setHeardRun(run));
    return () => void (isNewest = false);
  }, [isTelling, run]);
  // There is nothing to help with any more. Whoever asks for it hears the question once more.
  const askAgain = useEffectEvent(() => isChoice && !hasLeft && void api.say(endingText(spoken)));
  useEffect(() => void (env.hint > 0 && askAgain()), [env.hint]);
  useEnding(isEnded && (!isChoice || hasLeft), hasLeft || heardRun === run, env, api);

  const restart = () => {
    // The question has its answer.
    void api.say('');
    setRun(run + 1);
    setHasLeft(false);
    onRestart();
    // In other places, or everybody would know them.
    play.restart(createRng(seedFor(match.seed, run + 1, 1)).shuffle(dealt), match.begins === 'child' ? child : other(child));
  };
  const canRestart = !isStill && (outcome === null || isChoice);
  return {
    score, turn, child, partner, nudge,
    isThinking: isFriendsTurn,
    names: [t(nameOf(0)), t(nameOf(1))],
    ending: isEnded && result !== null ? { outcome: outcome!, result, text: endingText(t), isChoice } : null,
    setPartner: (next) => {
      if (!canRestart || next === partner) return;
      setPartner(next);
      restart();
    },
    // Nobody can forget a card again that was open.
    canUndo: false,
    again: () => canRestart && restart(),
    goOn: () => {
      if (isStill || !isChoice || hasLeft) return;
      report();
      setHasLeft(true);
    },
  };
}
