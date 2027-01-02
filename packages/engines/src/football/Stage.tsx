import { useMemo, useRef, useState } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { arrange } from './arrange.ts';
import type { FootballConfig, FootballRound } from './logic.ts';
import { Match } from './Match.tsx';
import type { ShapeName } from './pitch.ts';
import { placeIn, type Place } from './place.ts';
import './football.css';

/** Finds the pitch that fits this screen best. A screen that is turned gets another pitch, and the ball lies ready again. */
export function Stage(props: StageProps<FootballConfig, FootballRound>) {
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  /** Once the ball is in the net the pitch stays, or whoever turns the screen now would have to shoot again. */
  const [kept, setKept] = useState<ShapeName[]>();
  const place = useMemo(() => (size.width > 0 && size.height > 0 ? placeIn(size, kept) : null), [size, kept]);
  return (
    <div ref={stage} className="fb-stage" data-still={props.env.held || undefined}>
      {place && <Shape key={place.shape} {...props} place={place} onSolved={() => setKept([place.shape])} />}
    </div>
  );
}

function Shape({ place, ...props }: StageProps<FootballConfig, FootballRound> & { place: Place; onSolved(): void }) {
  const { round } = props;
  const arranged = useMemo(() => arrange(round, place.shape), [round, place.shape]);
  return <Match {...props} {...arranged} place={place} />;
}
