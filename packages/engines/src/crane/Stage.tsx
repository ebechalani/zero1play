import { useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import './crane.css';
import type { CraneConfig, CraneRound } from './logic.ts';
import { Pad } from './Pad.tsx';
import { Plan } from './Plan.tsx';
import { arrange } from './room.ts';
import { S } from './strings.ts';
import { useCrane } from './useCrane.ts';
import type { Direction } from './world.ts';
import { Yard } from './Yard.tsx';

const ARROWS: Record<string, Direction> = { ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left' };
/** Somebody types there, or chooses in a menu. The crane does not listen then. */
const BUSY = 'input, select, textarea, [contenteditable], [role="slider"], [role="dialog"], [role="menu"], [role="radiogroup"], dialog';
/** Milliseconds to look at a yard that is like the plan. */
const LOOK = 1000;

/** A yard with a crane, the plan beside it, and a joystick. Left is left in every language. */
export function Stage({ round, env, api }: StageProps<CraneConfig, CraneRound>) {
  const { t } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const crane = useCrane({ round, env, api });
  const { isDone, held, motion, advice } = crane;

  const [isSeen, setSeen] = useState(false);
  useEffect(() => {
    if (!isDone) return;
    const timer = setTimeout(() => setSeen(true), LOOK / env.speed);
    return () => clearTimeout(timer);
  }, [isDone, env.speed]);
  useEnding(isDone, isSeen, env, api);
  const tellEnd = useEffectEvent(() => api.announce(t(S.done)));
  useEffect(() => {
    if (isDone) tellEnd();
  }, [isDone]);

  /** After a thing has arrived, a key that is still held down must not move the next one. */
  const mustLetGo = useRef(false);
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || !crane.isActive) return;
    const on = event.target instanceof Element ? event.target : null;
    if (on?.closest(BUSY)) return;
    const direction = ARROWS[event.key];
    if (direction) {
      event.preventDefault();
      if (!event.repeat) mustLetGo.current = false;
      else if (mustLetGo.current || !crane.isReady()) return;
      if (!crane.step(direction)) mustLetGo.current = true;
    } else if (event.key === ' ' && !on?.closest('button, a')) {
      event.preventDefault();
      if (!event.repeat) crane.skip();
    }
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKey(event);
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, []);

  const room = useMemo(() => (width > 0 ? arrange({ width, height }, round.cols, round.rows, env.scale) : null), [width, height, round, env.scale]);
  // On the first level the plan shows where the thing on the magnet stands there. That is how one learns to read it.
  const twin = advice ? advice.thing : env.difficulty === 1 ? held : null;
  const point = (thing: number) => {
    void api.sayResource(env.resource(round.things[thing].id)!);
    crane.send(thing);
  };
  return (
    <div ref={stage} className="cr-stage" dir="ltr" data-calm={env.reducedMotion || undefined} data-done={isDone || undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {room && (
        <>
          <Yard round={round} env={env} api={api} crane={crane} box={room.yard} cell={room.cell} />
          <Plan round={round} env={env} box={room.plan} cell={room.small} twin={twin} places={crane.places} onTap={point} />
          <Pad box={room.pad} motion={motion} invites={!crane.hasSteered && held !== null} disabled={!crane.isActive} onStep={crane.step} speed={env.speed} />
        </>
      )}
    </div>
  );
}
