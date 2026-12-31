import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { CharacterView, heard, Picture, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { AnswerStage } from './AnswerStage.tsx';
import type { NumberLineConfig } from './logic.ts';
import type { JumpRound } from './pond.ts';
import { Arcs, PondToy, Shell, type Stone } from './PondToy.tsx';
import { pondOf, stoneAt, type PondShape } from './shape.ts';
import { P, S } from './strings.ts';
import { noteAt } from './tune.ts';
import { useAnswer } from './useAnswer.ts';
import { useHops } from './useHops.ts';

/** The friend wants to get to the shell. How many jumps is it? */
export function Jump({ round: { first, last, legs, way, answer: kind, goalId }, env, api }: StageProps<NumberLineConfig, JumpRound>) {
  const { t, tn, n } = useLocale();
  const [leg, setLeg] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const isDone = leg === legs.length;
  useEnding(isDone, isHeard, env, api);
  const isShown = isDone || env.reveal;
  const now = legs[Math.min(leg, legs.length - 1)];
  const goal = legs.at(-1)!.to;
  const dir = now.to > now.from ? 1 : -1;

  const box = useRef<HTMLDivElement>(null);
  const friend = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const count = last - first + 1;
  const shape = size.width > 0 ? pondOf(size, count) : null;

  const hops = useHops({
    start: legs[0].from, first, last, isCalm: env.reducedMotion, isPaused: env.paused, speed: env.speed,
    onHop: (stone) => api.note(noteAt((stone - first) / (count - 1)), { instrument: 'marimba', seconds: 0.4 }),
    onArrive: (stone) => {
      if (stone !== now.to) {
        api.announce(t((stone - now.to) * dir > 0 ? S.far : S.short));
        return false;
      }
      setLeg(leg + 1);
      api.sparkle(friend.current);
      if (leg + 1 < legs.length) api.announce(t(S.ten, { n: n(stone) }));
      const saying = api.say(String(now.jumps));
      if (leg + 1 === legs.length) void heard(saying, env.speed).then(() => setHeard(true));
      return true;
    },
  });
  const isWaiting = hops.phase === 'waits' && !isDone;
  const answer = isWaiting ? now.jumps : null;
  const answering = useAnswer({
    env, answer,
    onAnswer: (jumps) => {
      api.attempt({ question: `jump ${leg}`, correct: jumps === now.jumps });
      if (jumps > 0) hops.go(jumps, dir);
    },
  });

  const at = env.reveal ? goal : hops.at;
  const isTen = way === 'ten';
  const stones = Array.from({ length: count }, (_, i): Stone => {
    const value = first + i;
    const isNamed = !isTen || value % 10 === 0 || value === goal || value === legs[0].from;
    return { value, text: isNamed ? n(value) : '', look: value === goal ? 'goal' : isTen && value % 10 === 0 ? 'ten' : 'plain' };
  });
  const touch = (value: number, stone: SVGGElement) => {
    if (env.paused || env.reveal) return;
    if (!env.reducedMotion) stone.animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.04, .94)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 420 / env.speed, easing: 'ease-out' });
    api.note(noteAt((value - first) / (count - 1)), { instrument: 'marimba', seconds: 0.4 });
    if (isWaiting && stones[value - first].text) void api.say(String(value));
  };

  const bubble = isShown ? null : hops.phase === 'jumps' ? n(hops.done) : answering.typed ? n(Number(answering.typed)) : hops.phase === 'looks' ? n(hops.done) : t(S.unknown);
  const goalAt = shape && stoneAt(shape, goal - first);
  const goalSize = shape ? Math.max(shape.stone * 0.86, 46) : 0;
  const isRunning = hops.phase !== 'waits';
  return (
    <AnswerStage env={env} kind={kind} answering={answering} answer={answer ?? (env.reveal ? now.jumps : null)} values={now.choices} used={isDone ? [now.jumps] : []}>
      <div ref={box} className="nl-pond" role="group" aria-label={t(S.stones, { from: n(first), to: n(last), n: n(at), goal: n(isTen && leg === 0 ? now.to : goal) })}>
        {shape && goalAt && (
          <>
            <PondToy shape={shape} width={size.width} height={size.height} stones={stones} onTouch={touch} />
            {isWaiting && !env.reveal && <i className="nl-spot nl-spot-stone" style={{ left: stoneAt(shape, now.to - first).x, top: stoneAt(shape, now.to - first).y, width: shape.stone * 1.24, height: shape.stone * 0.96 }} />}
            {/* The jumps that were done, or all of them as a hint. */}
            {legs.slice(0, env.reveal ? legs.length : leg).map((done, i) => (
              <Arcs key={i} shape={shape} {...size} from={done.from - first} count={done.jumps} dir={dir} look="done" label={n} />
            ))}
            {isRunning && <Arcs shape={shape} {...size} from={hops.from - first} count={hops.done} dir={hops.dir} look="done" label={n} />}
            {isWaiting && !env.reveal && answering.help > 0 && <Arcs shape={shape} {...size} from={now.from - first} count={now.jumps} dir={dir} look="hint" label={(step) => (answering.help >= 2 ? n(step) : '')} />}
            <div className="nl-goal" data-found={isShown || undefined} style={{ width: goalSize, height: goalSize, transform: `translate(${goalAt.x - goalSize / 2}px, ${goalAt.y - goalSize * 0.95 - (isShown ? shape.friend * 0.78 : 0)}px)` }}>
              <span>{goalId ? <Picture resource={env.resource(goalId)} alt="" /> : <Shell />}</span>
            </div>
            <Jumper ref={friend} shape={shape} index={at - first} isCalm={env.reducedMotion || env.reveal} pace={hops.phase === 'jumps' ? Math.max(170, 400 - now.jumps * 20) / env.speed : 420 / env.speed}>
              <CharacterView id={env.friend} expression={isShown ? 'celebrating' : hops.phase === 'looks' ? 'surprised' : hops.phase === 'jumps' ? 'happy' : 'idle'} look={[dir * 0.9, 0.3]} still={env.reducedMotion} />
              {bubble !== null && <b className="nl-bubble" data-look={hops.phase === 'looks' ? 'refused' : bubble === t(S.unknown) ? 'asked' : 'count'} style={{ fontSize: Math.max(22, Math.min(shape.friend * 0.26, 44)) }}>{bubble}</b>}
            </Jumper>
          </>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{isDone && tn(P.jumps, legs.reduce((sum, { jumps }) => sum + jumps, 0))}</p>
    </AnswerStage>
  );
}

/** Stands on a stone, and jumps in an arc when it is another one. */
function Jumper({ ref, shape, index, isCalm, pace, children }: { ref: RefObject<HTMLDivElement | null>; shape: PondShape; index: number; isCalm: boolean; pace: number; children: ReactNode }) {
  const { x, y } = stoneAt(shape, index);
  const width = shape.friend * 0.8;
  const place = { x: x - width / 2, y: y - shape.friend - shape.stone * 0.02 };
  const before = useRef({ index, ...place });
  useLayoutEffect(() => {
    const from = before.current;
    before.current = { index, ...place };
    if (isCalm || from.index === index) return;
    const high = shape.hop * (Math.abs(from.index - index) > 1 ? 1.8 : 1);
    const steps = 8;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const share = i / steps;
      return { transform: `translate(${from.x + (place.x - from.x) * share}px, ${from.y + (place.y - from.y) * share - 4 * high * share * (1 - share)}px)` };
    });
    ref.current?.animate(frames, { duration: pace });
  });
  return <div ref={ref} className="nl-jumper" style={{ width, height: shape.friend, transform: `translate(${place.x}px, ${place.y}px)` }}>{children}</div>;
}
