import type { StageProps } from '@zero1/engine-sdk';
import type { RobotConfig, RobotRound } from './logic.ts';
import { ProgramStage } from './ProgramStage.tsx';
import { ReadStage } from './ReadStage.tsx';
import { WheelStage } from './WheelStage.tsx';

/** One little world, and three things to do in it: write a program, follow one, or fill a wheel that repeats. */
export function Stage(props: StageProps<RobotConfig, RobotRound>) {
  const { answer, wheel } = props.round;
  if (answer) return <ReadStage {...props} answer={answer} />;
  if (wheel) return <WheelStage {...props} wheel={wheel} />;
  return <ProgramStage {...props} />;
}
