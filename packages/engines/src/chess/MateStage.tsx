import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Drawing } from '@zero1/art';
import { heard, showPace, useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { isSameMove } from '../kit/match/rules.ts';
import { Board, boardAspect, type Arrow, type Trace } from './Board.tsx';
import { describeMove } from './describe.ts';
import { PIECES } from './drawings.ts';
import type { ChessConfig, MateRound } from './logic.ts';
import { answerTo, isMate, matesIn } from './mate.ts';
import { readPosition, readMove } from './notation.ts';
import { Pips, Puzzle } from './Puzzle.tsx';
import { PUZZLES } from './puzzles.ts';
import { CHESS, chessRules, type ChessMove, type ChessState } from './rules.ts';
import { Says } from './Says.tsx';
import { S } from './strings.ts';
import { traceOf } from './trace.ts';

const rules = chessRules(CHESS);

interface Now {
  state: ChessState;
  /** What was played since the child began to think. */
  played: readonly ChessMove[];
  trace: Trace | null;
  /** Goes up with every move, also of the other side and also back again. */
  count: number;
  /** Moves that are left for the child. */
  left: number;
  /**
   * `child`: think and play. `answer`: the other side moves after a good first move. `escape`: it shows how the
   * king gets away, and `back` takes both moves back. `mate`: done.
   */
  phase: 'child' | 'answer' | 'escape' | 'back' | 'mate';
  /** Where the child began to think, for the way back. */
  from: ChessState;
}

/** Milliseconds before each step that the board makes by itself. */
const WAIT = { answer: 750, escape: 650, back: 1500 } as const;
/** The words about a draw are longer. */
const READ = 1500;
const SHOW = 900;

/** Mate in one or two moves. Whatever does not work shows how the king gets away, and then the child tries again. */
export function MateStage({ config, round, env, api }: StageProps<ChessConfig, MateRound>) {
  const { t, spoken } = useLocale();
  const [position, key] = PUZZLES[round.kind][round.puzzle]!;
  const total = round.kind === 'two' ? 2 : 1;
  const [now, setNow] = useState<Now>(() => {
    const state = readPosition(position);
    return { state, played: [], trace: null, count: 0, left: total, phase: 'child', from: state };
  });
  const [isHeard, setIsHeard] = useState(false);
  const { state, count, left, phase } = now;
  /** The other side has no answer at all, and nobody attacks its king. */
  const isStuck = phase === 'back' && state.turn === 1;
  /** What to play now. */
  const solution = phase === 'child' ? (left === 2 ? readMove(key) : (matesIn(rules, state)[0] ?? null)) : null;
  const go = (move: ChessMove, change: Partial<Now>) => {
    const next = rules.play(state, move);
    setNow({ ...now, state: next, played: [...now.played, move], trace: traceOf(next, move), count: count + 1, ...change });
  };
  const goBack = () => {
    const slides = now.played.map(({ from, to }) => [to, from] as const);
    setNow({ ...now, state: now.from, played: [], trace: { slides, isBack: true }, count: count + 1, phase: 'child' });
  };

  const play = (move: ChessMove, square: HTMLElement): boolean => {
    if (env.paused || env.reveal || phase !== 'child' || !rules.moves(state).some((legal) => isSameMove(legal, move))) return false;
    const next = rules.play(state, move);
    api.sfx(next.took >= 0 ? 'flip' : 'drop');
    api.announce(describeMove(t, state, move, 8, 8));
    if (isMate(rules, next)) {
      go(move, { left: 0, phase: 'mate' });
      api.sparkle(square);
      api.attempt({ question: 'mate', correct: true });
      void heard(api.say(spoken(S.mate)), env.speed).then(() => setIsHeard(true));
    } else if (left === 2 && isSameMove(move, solution)) {
      go(move, { left: 1, phase: 'answer' });
      api.attempt({ question: 'first', correct: true });
    } else {
      go(move, { phase: 'escape' });
      api.attempt({ question: left === 2 ? 'first' : 'mate', correct: false });
    }
    return true;
  };

  /* The board plays on by itself: the other side answers, and what did not work is taken back. */
  const goOn = useEffectEvent(() => {
    if (phase === 'back') {
      api.sfx('whoosh');
      return goBack();
    }
    const answer = answerTo(rules, state, left - (phase === 'escape' ? 1 : 0));
    if (answer) {
      const next = rules.play(state, answer);
      api.sfx(next.took >= 0 ? 'flip' : 'drop');
      api.announce(phase === 'escape' ? t(S.escaped) : describeMove(t, state, answer, 8, 8));
      go(answer, phase === 'escape' ? { phase: 'back' } : { phase: 'child', from: next, played: [] });
    } else {
      api.announce(t(S.stalemate));
      setNow({ ...now, phase: 'back' });
    }
  });
  const isStill = env.paused || env.reveal;
  useEffect(() => {
    if (isStill || !(phase in WAIT)) return;
    const timer = setTimeout(goOn, (WAIT[phase as keyof typeof WAIT] + (isStuck ? READ : 0)) / env.speed);
    return () => clearTimeout(timer);
  }, [phase, isStill, isStuck, env.speed]);

  /* The solution, one move after the other. */
  const show = useEffectEvent(() => {
    if (phase === 'escape' || phase === 'back') return goBack();
    const move = phase === 'answer' ? answerTo(rules, state, left) : solution;
    if (!move) return;
    api.sfx('drop');
    const next = rules.play(state, move);
    if (phase === 'answer') go(move, { phase: 'child', from: next, played: [] });
    else go(move, isMate(rules, next) ? { left: 0, phase: 'mate' } : { left: left - 1, phase: 'answer' });
  });
  const pace = useRef(0);
  useEffect(() => {
    if (!env.reveal || phase === 'mate') return;
    // With two moves to come the other side answers in between. Whatever did not work goes back first.
    const steps = 2 * left - (phase === 'child' ? 1 : 0);
    pace.current ||= showPace(steps, SHOW / env.speed);
    const timer = setTimeout(show, pace.current);
    return () => clearTimeout(timer);
  }, [env.reveal, env.speed, phase]);

  useEnding(phase === 'mate', isHeard, env, api);

  const points = solution && (env.hint > 0 || env.reveal);
  const arrows: Arrow[] = points && (env.hint > 1 || env.reveal) ? [{ from: solution.from, to: solution.to, kind: 'tip' }] : [];
  const check = rules.inCheck(state);
  const plate = (
    <>
      <span className="ch-sign" data-target="">
        <Drawing svg={PIECES.k!} />
      </span>
      <Pips used={total - left} best={total} />
    </>
  );
  return (
    <Puzzle env={env} aspect={boardAspect(8, 8, config.letters)} plate={plate}>
      {(width) => (
        <Board
          cols={8}
          rows={8}
          width={width}
          letters={config.letters}
          cells={state.cells}
          moves={phase === 'child' && !isStill ? rules.moves(state) : []}
          count={count}
          trace={now.trace}
          check={check >= 0 ? check : undefined}
          isMate={phase === 'mate'}
          glow={points ? [solution.from] : []}
          arrows={arrows}
          invites={count === 0 && !points}
          onMove={play}
          api={api}
        >
          {phase === 'back' && <Says where={Math.floor(state.cells.indexOf('k') / 8) >= 4 ? 'top' : 'bottom'}>{t(isStuck ? S.stalemate : S.escaped)}</Says>}
        </Board>
      )}
    </Puzzle>
  );
}
