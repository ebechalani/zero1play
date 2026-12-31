import type { StageProps } from '@zero1/engine-sdk';
import { Free } from './Free.tsx';
import { Gates } from './Gates.tsx';
import { Light } from './Light.tsx';
import type { CircuitConfig, CircuitRound } from './logic.ts';
import './circuit.css';
import './parts.css';
import './gates.css';

export function Stage({ round, ...rest }: StageProps<CircuitConfig, CircuitRound>) {
  if (round.mode === 'light') return <Light round={round} {...rest} />;
  if (round.mode === 'gates') return <Gates round={round} {...rest} />;
  return <Free round={round} {...rest} />;
}
