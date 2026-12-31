import type { CSSProperties } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import './codes.css';
import './machines.css';
import { LightLamps } from './Lamps.tsx';
import type { CodesConfig, CodesRound } from './logic.ts';
import { Paints } from './numerals.tsx';
import { ReadNumber } from './ReadNumber.tsx';
import { ReadSigns } from './ReadSigns.tsx';
import { WriteBraille } from './WriteBraille.tsx';
import { WriteMorse } from './WriteMorse.tsx';
import { WriteRoman } from './WriteRoman.tsx';

export function Stage(props: StageProps<CodesConfig, CodesRound>) {
  return (
    <div className="codes-stage" data-calm={props.env.reducedMotion || undefined} style={{ '--z1-speed': props.env.speed } as CSSProperties}>
      <Paints />
      {game(props)}
    </div>
  );
}

function game({ round, ...rest }: StageProps<CodesConfig, CodesRound>) {
  switch (round.kind) {
    case 'read':
      return <ReadSigns round={round} {...rest} />;
    case 'write':
      return round.code === 'braille' ? <WriteBraille round={round} {...rest} /> : <WriteMorse round={round} {...rest} />;
    case 'read-number':
      return <ReadNumber round={round} {...rest} />;
    case 'write-roman':
      return <WriteRoman round={round} {...rest} />;
    case 'light':
      return <LightLamps round={round} {...rest} />;
  }
}
