// Two wheels for a number with tenths: whole bars in front of the point, slices behind it.
import { useState } from 'react';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { splitTenths } from './amounts.ts';
import { S } from './strings.ts';
import { wayTo, Wheel } from './Wheel.tsx';
import { pointOf } from './words.ts';

interface Options {
  /** In tenths. */
  answer: number;
  env: StageEnv;
  api: StageApi;
  onRight(): void;
}

export function useDecimalWheels({ answer, env, api, onRight }: Options) {
  const [set, setSet] = useState({ wholes: 0, slices: 0 });
  const [isTouched, setTouched] = useState(false);
  const [misses, setMisses] = useState({ wholes: 0, slices: 0 });
  const [isSolved, setSolved] = useState(false);
  const goal = splitTenths(answer);
  const isOver = isSolved || env.reveal;
  return {
    now: isOver ? goal : set,
    goal, misses, isTouched, isSolved, isOver,
    /** Somebody asked for help, or it did not fit yet. */
    isHelped: env.hint > 0 || misses.wholes + misses.slices > 0,
    turn(patch: Partial<typeof set>) {
      setSet({ ...set, ...patch });
      setTouched(true);
      api.sfx('turn');
    },
    check() {
      if (isOver || env.paused) return;
      const areWholesRight = set.wholes === goal.wholes;
      const areSlicesRight = set.slices === goal.slices;
      const correct = areWholesRight && areSlicesRight;
      api.attempt({ question: 'wholes', correct: areWholesRight, quiet: !correct && areWholesRight });
      api.attempt({ question: 'slices', correct: areSlicesRight, quiet: correct || areSlicesRight || !areWholesRight });
      if (!correct) return setMisses({ wholes: misses.wholes + Number(!areWholesRight), slices: misses.slices + Number(!areSlicesRight) });
      setSolved(true);
      onRight();
    },
  };
}

/** `isLater`: something else wants to be touched first. */
export function DecimalWheels({ wheels, most, env, isLater = false }: { wheels: ReturnType<typeof useDecimalWheels>; most: number; env: StageEnv; isLater?: boolean }) {
  const locale = useLocale();
  const { t } = locale;
  const { now, goal, misses, isOver, isTouched, turn } = wheels;
  const callsTo = (key: 'wholes' | 'slices') => (env.hint > 1 && !isOver ? wayTo(now[key], goal[key]) : null);
  const isInviting = !isLater && !isTouched && !isOver && !env.paused && env.difficulty === 1;
  return (
    <div className="fx-point" dir="ltr">
      <Wheel tone="ones" label={t(S.ones)} value={now.wholes} max={Math.max(1, most, goal.wholes)} isStill={env.paused} isRight={isOver} shaken={misses.wholes} calling={callsTo('wholes')} onChange={(wholes) => turn({ wholes })} />
      <i>{pointOf(locale)}</i>
      <Wheel tone="tenths" label={t(S.tenths)} value={now.slices} max={9} isStill={env.paused} isRight={isOver} shaken={misses.slices} calling={callsTo('slices') ?? (isInviting ? 'up' : null)} onChange={(slices) => turn({ slices })} />
    </div>
  );
}
