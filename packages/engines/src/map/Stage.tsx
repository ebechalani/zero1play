import { useRef, type CSSProperties } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { AnimalStage } from './AnimalStage.tsx';
import { FindStage } from './FindStage.tsx';
import { LandStage } from './LandStage.tsx';
import type { MapConfig, MapRound } from './logic.ts';
import { WonderStage } from './WonderStage.tsx';
import './map.css';
import './board.css';

export function Stage({ round, roundIndex, env, api }: StageProps<MapConfig, MapRound>) {
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  const common = { env, api, size, isFirst: roundIndex === 0 };
  return (
    <div ref={stage} className="mp-stage" style={{ '--z1-speed': env.speed } as CSSProperties}>
      {size.width > 0 && (
        round.kind === 'animals' ? <AnimalStage round={round} {...common} />
        : round.kind === 'wonders' ? <WonderStage round={round} {...common} />
        : round.kind === 'find' ? <FindStage round={round} {...common} />
        : <LandStage round={round} {...common} />
      )}
    </div>
  );
}
