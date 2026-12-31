import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { heard, showPace, useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { other, type Side } from '../kit/match/rules.ts';
import { Board, boardAspect, type Trace } from './Board.tsx';
import { countOf, EMPTY, rowOf, turned, type Size } from './board.ts';
import type { DraughtsConfig, PuzzleRound } from './logic.ts';
import { FLIGHT, HOP, WALK } from './motion.ts';
import { PUZZLES } from './puzzles.ts';
import { PuzzleTable } from './PuzzleTable.tsx';
import { beginningWith, draughtsRules, type DraughtsMove, type DraughtsState } from './rules.ts';
import { Says } from './Says.tsx';
import { answerOf, solutionOf } from './solve.ts';
import { S } from './strings.ts';

interface Now {
  state: DraughtsState;
  trace: Trace | null;
  /** Goes up with every move, also of the other side and also back again. */
  count: number;
  /** Moves that are left for the child. */
  left: number;
  /**
   * `child`: think and play. `answer`: the other side takes what it was given. `tried`: the other side answers a first
   * move that does not help. `back`: everything goes back to where the child began to think. `done`: all are taken.
   */
  phase: 'child' | 'answer' | 'tried' | 'back' | 'done';
  /** Where the child began to think. */
  from: DraughtsState;
}
/** Milliseconds before the other side answers, and before everything goes back. */
const [PAUSE, LOOK] = [450, 2300];
/** Hops and pauses of the longest solution, also when a wrong first move has to be taken back before. */
const LONGEST = 14;

const timeOf = ({ path, took }: DraughtsMove) => (took.length > 0 ? path.length * HOP + FLIGHT / 2 : WALK);
const traceOf = (state: DraughtsState, move: DraughtsMove): Trace => ({ path: [move.from, ...move.path], took: move.took, gone: state.gone, isCrowned: state.isCrowned });

/** All pieces in one go. What does not work is seen to its end, and then the child tries again. */
export function PuzzleStage({ round, env, api }: StageProps<DraughtsConfig, PuzzleRound>) {
  const { t, spoken } = useLocale();
  const cells = PUZZLES[round.kind][round.puzzle]!;
  const size: Size = cells.length === 18 ? 6 : 8;
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const rules = useMemo(() => draughtsRules({ size, form: 'simple', mustTake: true }), [size]);
  const total = round.kind === 'first' ? 2 : 1;
  const [now, setNow] = useState<Now>(() => {
    const state = beginningWith(child === 0 ? cells : turned(cells), child);
    return { state, trace: null, count: 0, left: total, phase: 'child', from: state };
  });
  const [isHeard, setIsHeard] = useState(false);
  /** The move whose last hop was seen. Only then anybody says how it went. */
  const [seen, setSeen] = useState(-1);
  const [inHand, setInHand] = useState(0);
  const { state, trace, count, left, phase } = now;
  const all = countOf(cells, 1);
  const wrongWords = left > 1 ? S.another : S.left;
  const solution = useMemo(() => (phase === 'child' ? solutionOf(rules, state, left) : null), [rules, state, left, phase]);
  const pace = env.reveal ? showPace(LONGEST, HOP / env.speed) : Infinity;

  const go = (move: DraughtsMove, change: Partial<Now>) => {
    const next = rules.play(state, move);
    setNow({ ...now, state: next, trace: traceOf(next, move), count: count + 1, ...change });
  };
  const goBack = () => {
    const returns = [...now.from.cells].flatMap((letter, at) => (letter !== EMPTY && letter !== state.cells[at] ? [at] : []));
    setNow({ ...now, state: now.from, trace: { path: [0, 0], took: [], gone: '', isCrowned: false, returns }, count: count + 1, phase: 'child' });
  };

  const play = (move: DraughtsMove) => {
    if (env.paused || env.reveal || phase !== 'child') return;
    if (left > 1) {
      const isRight = move.from === solution?.from && move.path[0] === solution.path[0];
      go(move, { phase: isRight ? 'answer' : 'tried', left: isRight ? 1 : left });
      return api.attempt({ question: 'first', correct: isRight, quiet: true });
    }
    const isAll = move.took.length === countOf(state.cells, other(child));
    go(move, isAll ? { left: 0, phase: 'done' } : { phase: 'back' });
    api.attempt({ question: 'all', correct: isAll, quiet: true });
  };

  /* The board plays on by itself: the other side answers, and what did not work is taken back. */
  const goOn = useEffectEvent(() => {
    const answer = phase === 'back' ? null : answerOf(rules, state);
    if (!answer) {
      api.sfx('whoosh');
      return goBack();
    }
    const next = rules.play(state, answer);
    go(answer, phase === 'tried' ? { phase: 'back' } : { phase: 'child', from: next });
  });
  const lastTime = trace && !trace.returns && !env.reducedMotion ? timeOf({ from: trace.path[0]!, path: trace.path.slice(1), took: [...trace.took] }) : 0;
  const isStill = env.paused || env.reveal;
  const isWaiting = phase === 'answer' || phase === 'tried' || phase === 'back';
  useEffect(() => {
    if (isStill || !isWaiting) return;
    const timer = setTimeout(goOn, (lastTime + (phase === 'back' ? LOOK : PAUSE)) / env.speed);
    return () => clearTimeout(timer);
  }, [phase, isStill, isWaiting, lastTime, env.speed]);

  /* How it went is heard after the last hop, and not before. */
  const judge = useEffectEvent(() => {
    setSeen(count);
    const isWrong = phase === 'back';
    api.sfx(isWrong ? 'retry' : 'correct');
    api.mascot(isWrong ? 'encouraging' : 'happy', 1300);
    if (phase === 'answer') return;
    const words = isWrong ? wrongWords : S.all;
    api.announce(t(words));
    const saying = api.say(spoken(words));
    if (!isWrong) void heard(saying, env.speed).then(() => setIsHeard(true));
  });
  const isJudged = phase === 'answer' || phase === 'back' || phase === 'done';
  useEffect(() => {
    if (isStill || !isJudged || seen === count) return;
    const timer = setTimeout(judge, lastTime / env.speed);
    return () => clearTimeout(timer);
  }, [isStill, isJudged, seen, count, lastTime, env.speed]);

  /* The solution, one move after the other. */
  const show = useEffectEvent(() => {
    if (phase === 'tried' || phase === 'back') return goBack();
    if (phase === 'answer') {
      const answer = answerOf(rules, state)!;
      return go(answer, { phase: 'child', from: rules.play(state, answer) });
    }
    if (solution) go(solution, left > 1 ? { left: 1, phase: 'answer' } : { left: 0, phase: 'done' });
  });
  useEffect(() => {
    if (!env.reveal || phase === 'done') return;
    const hops = trace && !trace.returns ? trace.path.length - 1 : 0;
    const timer = setTimeout(show, pace * (hops + 1));
    return () => clearTimeout(timer);
  }, [env.reveal, phase, pace, trace]);

  useEnding(phase === 'done', isHeard, env, api);

  const isHelped = solution !== null && env.hint > 0 && !env.reveal;
  const isSeen = seen === count || env.reveal;
  /** Pieces in a row as it is seen. The words lie where they hide fewer of them. */
  const inRow = (row: number) => [...state.cells].filter((letter, at) => letter !== EMPTY && rowOf(size, at) === (child === 1 ? size - 1 - row : row)).length;
  const inPlay = countOf(state.cells, other(child));
  return (
    <PuzzleTable env={env} aspect={boardAspect(size)} victims={other(child)} all={all} taken={all - inPlay + inHand} isGiven={total === 1 ? null : left < 2}>
      {(width) => (
        <Board
          size={size}
          width={width}
          isTurned={child === 1}
          cells={state.cells}
          turn={state.turn}
          moves={phase === 'child' ? rules.moves(state) : []}
          isOpen={phase === 'child' && !isStill}
          count={count}
          trace={trace}
          tip={isHelped ? solution : null}
          isTipShort={env.hint < 2}
          isShowing={env.reveal}
          pace={pace}
          dances={!isSeen ? null : phase === 'back' ? other(child) : phase === 'done' ? child : null}
          onMove={play}
          onHand={setInHand}
          env={env}
          api={api}
        >
          {phase === 'back' && isSeen && <Says where={inRow(0) <= inRow(size - 1) ? 'top' : 'bottom'}>{t(wrongWords)}</Says>}
        </Board>
      )}
    </PuzzleTable>
  );
}
