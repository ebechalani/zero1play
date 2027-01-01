import type { CSSProperties, ReactNode } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { Drumming } from './Drumming.tsx';
import { Echo } from './Echo.tsx';
import { Free } from './Free.tsx';
import type { MusicConfig, MusicRound } from './logic.ts';
import { Names } from './Names.tsx';
import { Read } from './Read.tsx';
import './music.css';

export function Stage({ round, ...rest }: StageProps<MusicConfig, MusicRound>) {
  return (
    <div className="mu-room" data-held={rest.env.held || undefined} style={{ '--z1-speed': rest.env.speed } as CSSProperties}>
      {stageOf({ round, ...rest })}
    </div>
  );
}

function stageOf({ round, ...rest }: StageProps<MusicConfig, MusicRound>): ReactNode {
  switch (round.mode) {
    case 'echo':
      return <Echo round={round} {...rest} />;
    case 'free':
      return <Free round={round} {...rest} />;
    case 'names':
      return <Names round={round} {...rest} />;
    case 'read':
      return <Read round={round} {...rest} />;
    case 'rhythm':
      return <Drumming round={round} {...rest} />;
  }
}
