import { useMemo, useRef } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { arrange } from './arrange.ts';
import type { FootballConfig, FootballRound } from './logic.ts';
import { Match } from './Match.tsx';
import { placeIn, type Place } from './place.ts';
import './football.css';

/** Finds the pitch that fits this screen best. A screen that is turned gets another pitch, and the ball lies ready again. */
export function Stage(props: StageProps<FootballConfig, FootballRound>) {
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const place = useMemo(() => (size.width > 0 && size.height > 0 ? placeIn(size) : null), [size]);
  return (
    <div ref={stage} className="fb-stage">
      {place && <Shape key={place.shape} {...props} place={place} />}
    </div>
  );
}

function Shape({ place, ...props }: StageProps<FootballConfig, FootballRound> & { place: Place }) {
  const { round } = props;
  const arranged = useMemo(() => arrange(round, place.shape), [round, place.shape]);
  return <Match {...props} {...arranged} place={place} />;
}
