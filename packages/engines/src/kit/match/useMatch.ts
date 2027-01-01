import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { createRng, type Rng } from '@zero1/core';
import { heard, useEnding, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { backward, beginning, forward, now, reportsOf, resultFor, seedFor, timesSeen, verdict, type Partner, type Result } from './match.ts';
import { usePartner } from './partner.ts';
import { isSameMove, other, type Outcome, type Rules, type Side } from './rules.ts';
import { FRIENDS, kinder, ponder, think, type Strength } from './search.ts';
import { ENDING, S, SIDE_NAMES, type EndingWords } from './strings.ts';

export interface MatchOptions<State, Move> {
  rules: Rules<State, Move>;
  /** The first position. It also says who begins. */
  start: State;
  /** The side of the child. Default 0, the rings. */
  child?: Side;
  /** From the round. */
  seed: number;
  /** How well the friend plays. */
  strength: Strength;
  /** How good the tips are. Default: a strong friend. */
  tips?: Strength;
  /** Finds the moves of the friend, and the tips, instead of the search. For games in which something is hidden, or whose best move is easy to say. */
  choose?(state: State, rng: Rng, why: 'answer' | 'tip'): Move;
  /** Milliseconds until a move has been seen, when pieces fall, slide or are sown. The friend and the end of the match wait for it. */
  takes?(move: Move, state: State): number;
  /** A move in a few words, for those who listen to the screen: "column 3". `state` is the position before it. */
  describe(move: Move, state: State): string;
  /** Somebody has moved. Without it every move makes the sound of a piece that is put down. */
  onMove?(move: Move, by: Side, state: State): void;
  /** What the sides are called when two children play. Default: Zero and One. */
  sides?: readonly [Phrase, Phrase];
  /** Better words for the end. */
  words?: Partial<EndingWords>;
  /** Nobody can win against this friend, so a draw counts as a win. */
  isDrawBest?: boolean;
  env: StageEnv;
  api: StageApi;
}

/** What the table needs to know. A game without `Rules`, such as a memory for two, can fill this in itself. */
export interface TableMatch {
  /** Whose turn it is. Null when the match is over. */
  turn: Side | null;
  child: Side;
  partner: Partner;
  /** Starts the match again with this partner. */
  setPartner(partner: Partner): void;
  /** The friend is choosing its move. */
  isThinking: boolean;
  names: readonly [string, string];
  /** Null until everybody has seen the last move. */
  ending: Ending | null;
  canUndo: boolean;
  /** Missing in games where nothing can be taken back, such as cards that somebody has seen. */
  undo?(): void;
  /** Starts the same match again. */
  again(): void;
  /** Leaves the round as it is, after a match that the friend has won. */
  goOn(): void;
  /** Goes up when somebody touches the board while the friend is thinking. */
  nudge: number;
}

export interface Ending {
  outcome: Exclude<Outcome, null>;
  /** From the view of the child. */
  result: Result;
  text: string;
  /** The child chooses: the same match again, or on to the next one. Otherwise the round goes on by itself. */
  isChoice: boolean;
}

export interface Match<State, Move> extends TableMatch {
  state: State;
  undo(): void;
  /** The move that led here, for a mark on the board. */
  last: Move | null;
  /** The outcome as soon as the last move is made. */
  outcome: Outcome;
  /** What a child may play now. Empty while the friend thinks, while the game is paused and at the end. */
  moves: Move[];
  /** Plays a move. Returns false when it does not fit: the board shakes its head then. */
  play(move: Move): boolean;
  /** A good move, shown after a hint until somebody moves. */
  tip: Move | null;
  /** 0 before the first move. */
  count: number;
}

/** Milliseconds. */
const PAUSE = [500, 900] as const;
/** The last move is seen before anybody says who has won. */
const LOOK = 900;

// eslint-disable-next-line require-yield
function* chosen<Move>(move: Move): Generator<void, { move: Move }> {
  return { move };
}

export function useMatch<State, Move>(options: MatchOptions<State, Move>): Match<State, Move> {
  const { rules, start, child = 0, seed, tips = FRIENDS.strong, sides = SIDE_NAMES, words, isDrawBest, env, api } = options;
  const { t, spoken } = useLocale();
  const [partner, setPartner] = usePartner(api);
  const [track, setTrack] = useState(() => beginning<State, Move>(start));
  /** Two taps can come before React has drawn the first one. */
  const latest = useRef(track);
  const [nudge, setNudge] = useState(0);
  const [tip, setTip] = useState<Move | null>(null);
  /** So many hints are answered, or were forgotten because the child moved. */
  const [answered, setAnswered] = useState(0);
  /** The run whose end was announced, and the one whose last word was heard. */
  const [shownRun, setShownRun] = useState(-1);
  const [heardRun, setHeardRun] = useState(-1);
  const [hasLeft, setHasLeft] = useState(false);
  /** Matches that the friend has won in this round. */
  const losses = useRef(0);

  const state = now(track);
  const outcome = useMemo(() => verdict(rules, track), [rules, track]);
  const result = resultFor(outcome, child);
  const turn = outcome === null ? rules.turn(state) : null;
  const isShared = partner === 'beside';
  const isFriendsTurn = turn !== null && !isShared && turn !== child;
  const isStill = env.paused || env.reveal;
  const friend = env.resource(env.friend)?.name ?? (env.friend === 'zero' ? S.zero : S.one);
  const nameOf = (side: Side) => (isShared ? sides[side] : side === child ? S.me : friend);

  const show = (next: typeof track) => {
    latest.current = next;
    setTrack(next);
    setTip(null);
  };
  const advance = (move: Move) => {
    const by = rules.turn(state);
    show(forward(rules, track, move));
    if (options.onMove) options.onMove(move, by, state);
    else api.sfx('drop');
    api.announce(t(S.moved, { name: t(nameOf(by)), move: options.describe(move, state) }));
  };
  const restart = () => {
    // The question has its answer.
    void api.say('');
    setAnswered(env.hint);
    setHasLeft(false);
    show(beginning(start, track.run + 1));
  };

  const find = (strength: Strength, rng: Rng, why: 'answer' | 'tip') =>
    options.choose ? chosen(options.choose(state, rng, why)) : think(rules, state, strength, why === 'tip' ? null : rng, timesSeen(rules, track.states));
  /** The last move is still on its way. Nothing moves in calm mode. */
  const settling = () => (track.moves.length === 0 || env.reducedMotion ? 0 : (options.takes?.(track.moves.at(-1)!, track.states.at(-2)!) ?? 0));

  /* The friend thinks for as long as somebody would who sits at the table. */
  const answer = useEffectEvent(() => {
    const rng = createRng(seedFor(seed, track.run, track.moves.length));
    const pause = (settling() + rng.int(...PAUSE)) / env.speed;
    return ponder(find(kinder(options.strength, losses.current), rng, 'answer'), pause, ({ move }) => play(move, true));
  });
  const isThinking = isFriendsTurn && !isStill;
  useEffect(() => (isThinking ? answer() : undefined), [isThinking, track]);

  /* A tip is what a strong friend would play. */
  const wantsTip = env.hint > answered && turn !== null && !isFriendsTurn && !isStill;
  const advise = useEffectEvent(() =>
    ponder(find({ ...tips, variety: 0 }, createRng(seedFor(seed, -1, track.moves.length)), 'tip'), 0, ({ move }) => {
      setTip(move);
      setAnswered(env.hint);
      api.announce(t(S.tip, { move: options.describe(move, state) }));
    }),
  );
  useEffect(() => (wantsTip ? advise() : undefined), [wantsTip, env.hint, track]);

  /* The end: a look at the last move, a kind word, and the report. A lost match only counts when the child does not play it again. */
  const isEnded = shownRun === track.run && outcome !== null;
  const endingText = (say: typeof t) => {
    if (result === null) return '';
    const kind = result === 'draw' ? (isDrawBest && !isShared ? 'best' : 'draw') : isShared ? 'beside' : result;
    return say(words?.[kind] ?? ENDING[kind], { name: say(nameOf(outcome === 0 || outcome === 1 ? outcome : other(child))) });
  };
  // The ending says how it went. One sound is enough for the three questions, and none after a lost match.
  const report = () => {
    // The match is played. However few tries a teacher allows, nobody has to be shown an answer after a draw.
    api.markSolved();
    reportsOf(result!, partner, isDrawBest).forEach((question, i) => api.attempt({ ...question, quiet: i > 0 || result === 'lost' }));
  };
  const finish = useEffectEvent(() => {
    setShownRun(track.run);
    if (result === 'lost' && !isShared) losses.current++;
    else report();
    api.announce(endingText(t));
  });
  const wait = useEffectEvent(() => LOOK + settling());
  const isEndNew = outcome !== null && shownRun !== track.run && !isStill;
  useEffect(() => {
    if (!isEndNew) return;
    const timer = setTimeout(finish, wait() / env.speed);
    return () => clearTimeout(timer);
  }, [isEndNew, env.speed]);
  const isChoice = isEnded && result === 'lost' && !isShared;
  /* A menu can cut the last word off. It is said again then, and a question is always asked again. */
  const say = useEffectEvent(() => heard(api.say(endingText(spoken)), env.speed));
  const isAsking = isChoice ? !hasLeft : isEnded && heardRun !== track.run;
  const isTelling = isAsking && !env.held;
  useEffect(() => {
    if (!isTelling) return;
    let isNewest = true;
    void say().then(() => isNewest && setHeardRun(track.run));
    return () => void (isNewest = false);
  }, [isTelling, track.run]);
  // There is nothing to help with any more. Whoever asks for it hears the question once more.
  const askAgain = useEffectEvent(() => isChoice && !hasLeft && void api.say(endingText(spoken)));
  useEffect(() => void (env.hint > 0 && askAgain()), [env.hint]);
  useEnding(isEnded && (!isChoice || hasLeft), hasLeft || heardRun === track.run, env, api);

  function play(move: Move, isFriend = false): boolean {
    if (isStill || turn === null || latest.current !== track) return false;
    if (isFriendsTurn && !isFriend) {
      setNudge(nudge + 1);
      return false;
    }
    if (!rules.moves(state).some((legal) => isSameMove(legal, move))) return false;
    if (!isFriend) setAnswered(env.hint);
    advance(move);
    return true;
  }
  /** Nothing to change any more: the round is about to end. */
  const isOver = outcome !== null && !isChoice;
  const previous = backward(rules, track, isShared ? null : child);
  return {
    state,
    last: track.moves.at(-1) ?? null,
    count: track.moves.length,
    turn,
    outcome,
    moves: useMemo(() => (turn === null || isFriendsTurn || isStill ? [] : rules.moves(state)), [rules, state, turn, isFriendsTurn, isStill]),
    play: (move) => play(move),
    tip,
    isThinking: isFriendsTurn,
    child,
    partner,
    setPartner: (next) => {
      if (isStill || isOver || next === partner) return;
      setPartner(next);
      restart();
    },
    names: [t(nameOf(0)), t(nameOf(1))],
    ending: isEnded && result !== null ? { outcome, result, text: endingText(t), isChoice } : null,
    canUndo: previous !== null && outcome === null && !isStill,
    undo: () => {
      if (!previous || outcome !== null || isStill) return;
      show(previous);
      api.sfx('whoosh');
      api.announce(t(S.undone));
    },
    again: () => !isStill && !isOver && restart(),
    goOn: () => {
      if (isStill || !isChoice || hasLeft) return;
      report();
      setHasLeft(true);
    },
    nudge,
  };
}
