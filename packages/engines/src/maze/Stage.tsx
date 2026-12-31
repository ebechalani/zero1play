import { useRef, useState, type CSSProperties } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import './friend.css';
import { planStage } from './layout.ts';
import type { MazeConfig, MazeRound } from './logic.ts';
import './maze.css';
import './night.css';
import { Play } from './Play.tsx';

/** Chooses the maze that suits the stage. As soon as somebody plays with it, it stays, also when a tablet is turned. */
export function Stage({ round, roundIndex, env, api }: StageProps<MazeConfig, MazeRound>) {
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const [playing, setPlaying] = useState<number | null>(null);
  const plan = width > 0 && height > 0 ? planStage({ width, height, scale: env.scale, mode: round.mode, mazes: round.mazes, playing }) : null;
  return (
    <div ref={stage} className="mz-stage" data-calm={env.reducedMotion || undefined} style={{ '--z1-speed': env.speed } as CSSProperties}>
      {plan && <Play key={plan.index} round={round} isFirst={roundIndex === 0} env={env} api={api} plan={plan} onPlay={() => setPlaying(plan.index)} />}
    </div>
  );
}
