import type { StageProps } from '@zero1/engine-sdk';
import { Beach } from './Beach.tsx';
import type { TreasureConfig, TreasureRound } from './logic.ts';
import { MapStage } from './MapStage.tsx';
import './treasure.css';

export function Stage({ round, ...rest }: StageProps<TreasureConfig, TreasureRound>) {
  return round.kind === 'beach' ? <Beach round={round} {...rest} /> : <MapStage round={round} {...rest} />;
}
