import { useRef } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { Covered } from './Covered.tsx';
import { Hands } from './Hands.tsx';
import { pointer, type PointerConfig, type PointerRound } from './logic.ts';
import { useSpokenHint, useStandstill } from './moments.ts';
import './pointer.css';
import { Sides } from './Sides.tsx';
import { Touching } from './Touching.tsx';
import { Zoom } from './Zoom.tsx';

/** Each way to play has a file of its own. */
export function Stage({ config, round, roundIndex, env, api }: StageProps<PointerConfig, PointerRound>) {
  const root = useRef<HTMLDivElement>(null);
  useStandstill(root, env.held);
  useSpokenHint(env.hint, () => {
    // These two have more to say: which basket, and what to look for.
    if (round.mode !== 'sides' && round.mode !== 'zoom') void api.say(pointer.instructions!(config, env.difficulty));
  });
  const shared = { config, roundIndex, env, api };
  return (
    <div className="ptr-stage" ref={root}>
      {round.mode === 'both-hands' && <Hands round={round} {...shared} />}
      {round.mode === 'zoom' && <Zoom round={round} {...shared} />}
      {round.mode === 'sides' && <Sides round={round} {...shared} />}
      {(round.mode === 'wipe' || round.mode === 'tap' || round.mode === 'double') && <Covered round={round} {...shared} />}
      {round.mode === 'touch' && <Touching round={round} {...shared} />}
    </div>
  );
}
