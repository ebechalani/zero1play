import { useEffect, useEffectEvent, useState } from 'react';
import { UNKNOWN, useEnding, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Choices } from './Choices.tsx';
import type { SumsConfig } from './logic.ts';
import { S } from './strings.ts';
import './sums.css';
import './ten.css';
import { Slot, SumPlate, widthOf } from './SumPlate.tsx';
import type { FriendsRound } from './ten.ts';
import { TenFrame } from './TenFrame.tsx';

/** Milliseconds from one ball to the next, and to look at the full box. */
const BEAT = 170;
const LOOK = 1500;
/** Notes of the balls: do, re, mi, sol, la, and again. */
export const TUNE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];

/** How many are missing to make ten? */
export function TenFriends({ round, env, api }: StageProps<SumsConfig, FriendsRound>) {
  const { t, n, spoken } = useLocale();
  const { have, answer, isFirst, choices } = round;
  const [counted, setCounted] = useState(0);
  const [isFound, setFound] = useState(false);
  /** So many balls have fallen in and sung their note. */
  const [fallen, setFallen] = useState(0);
  const [isHeard, setHeard] = useState(false);
  const isShown = isFound || env.reveal;
  useEnding(isFound, isHeard, env, api);

  const fall = useEffectEvent(() => {
    if (fallen === answer) return setHeard(true);
    api.note(TUNE[fallen], { instrument: 'marimba', seconds: 0.4 });
    setFallen(fallen + 1);
  });
  useEffect(() => {
    if (!isFound || isHeard || env.paused) return;
    const timer = setTimeout(fall, (fallen === 0 ? 0 : fallen < answer ? BEAT : LOOK) / env.speed);
    return () => clearTimeout(timer);
  }, [isFound, isHeard, fallen, answer, env.paused, env.speed]);

  const touch = (place: number) => {
    if (isShown || env.paused) return;
    // Every touch counts one more empty place, wherever the finger is.
    const next = place >= have ? (counted >= answer ? 1 : counted + 1) : counted;
    setCounted(next);
    api.note(TUNE[place >= have ? next - 1 : place], { instrument: 'marimba', seconds: 0.4 });
  };
  const choose = (value: number, tile: HTMLElement | null) => {
    const correct = value === answer;
    api.attempt({ question: 'friend', correct });
    if (!correct) return;
    setFound(true);
    api.sparkle(tile);
  };

  const slot = <Slot value={isShown ? answer : null} />;
  const known = <b>{n(have)}</b>;
  const parts = isFirst ? [t(UNKNOWN), n(have)] : [n(have), t(UNKNOWN)];
  return (
    <div className="sm-ten" data-way="friends">
      <div className="sm-ten-box">
        <TenFrame
          first={have}
          second={isShown ? answer : 0}
          falls
          isFull={isShown}
          counted={isShown ? undefined : { from: have, to: have + (env.hint > 0 ? answer : counted) }}
          onTouch={touch}
        />
      </div>
      <SumPlate
        ems={widthOf([have, 10, answer], 2)}
        label={`${t(S.equals, { sum: t(S.plus, { a: parts[0], b: parts[1] }), n: n(10) })}. ${t(S.hear)}`}
        onHear={() => void api.say(spoken(S.fill, { n: 10 }))}
      >
        {isFirst ? slot : known} <i>+</i> {isFirst ? known : slot} <i>=</i> <b>{n(10)}</b>
      </SumPlate>
      <Choices env={env} values={choices} answer={answer} isFound={isFound} onChoose={choose} />
    </div>
  );
}
