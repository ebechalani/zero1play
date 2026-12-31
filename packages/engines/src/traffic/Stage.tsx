import { useMemo, useRef } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { readJam } from './jam.ts';
import { JAMS } from './jams.ts';
import { layTable } from './layout.ts';
import type { TrafficConfig, TrafficRound } from './logic.ts';
import { Park } from './Park.tsx';
import './tools.css';
import './traffic.css';

export function Stage({ config, round, roundIndex, env, api }: StageProps<TrafficConfig, TrafficRound>) {
  const box = useRef<HTMLDivElement>(null);
  const size = useStageSize(box);
  const [best, code] = JAMS[round.jam];
  const jam = useMemo(() => readJam(code, round.isMirrored), [code, round.isMirrored]);
  const table = useMemo(() => (size.width > 0 ? layTable(size, env.scale) : null), [size, env.scale]);
  return (
    <div ref={box} className="tf-stage" dir="ltr">
      {table && <Park jam={jam} best={best} seed={round.jam} count={round.count} around={config.around} isFirst={env.difficulty === 1 && roundIndex === 0 && !round.count} table={table} env={env} api={api} />}
    </div>
  );
}
