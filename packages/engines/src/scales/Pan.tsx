import type { ReactNode, Ref } from 'react';
import { DropTarget } from '@zero1/engine-sdk';
import { SUNK, type Machine } from './layout.ts';
import { Bowl } from './Machine.tsx';

export interface PanProps {
  side: 'left' | 'right';
  /** Moved up and down by the beam. */
  ref: Ref<HTMLDivElement>;
  machine: Machine;
  label: string;
  /** Something can be put here. */
  accepts: boolean;
  /** An empty pan asks for something: with a glowing ring that beats, or that only stands there. */
  calls: 'loud' | 'quiet' | undefined;
  isWanted: boolean;
  /** How much lies here. */
  sum: string | null;
  /** How much is missing, and how high that is shown. */
  gap: ReactNode;
  gapAt: number;
  children: ReactNode;
}

/** A bowl on the end of the beam. Its own middle is the end of the beam, and there it turns. */
export function Pan({ side, ref, machine, label, accepts, calls, isWanted, sum, gap, gapAt, children }: PanProps) {
  const { bowl, stem, room, pivot, arm } = machine;
  const floor = stem + bowl.depth * (1 - SUNK);
  const high = floor + room.height;
  return (
    <div ref={ref} className="scales-pan" data-side={side} style={{ left: pivot.x + (side === 'left' ? -arm : arm), top: pivot.y }}>
      <span className="scales-bowl-place" style={{ left: -bowl.width / 2, bottom: stem - bowl.depth * 0.35 }}><Bowl part="back" machine={machine} side={side} /></span>
      <DropTarget id={side} label={label} accepts={accepts} className="scales-target" data-wanted={isWanted || undefined} style={{ left: -bowl.width / 2, bottom: 0, width: bowl.width, height: high }}>
        {calls && <span className="scales-call" data-loud={calls === 'loud' || undefined} style={{ bottom: floor + bowl.depth * 0.1, width: Math.min(room.height * 0.72, room.width * 0.5) }} aria-hidden />}
        <div className="scales-pile" style={{ bottom: floor }}>{children}</div>
        {gap && <span className="scales-gap-place" style={{ bottom: floor + Math.min(gapAt + 4, room.height - 30) }}>{gap}</span>}
      </DropTarget>
      <span className="scales-bowl-place" data-front style={{ left: -bowl.width / 2, bottom: stem - bowl.depth * 0.35 }}>
        <Bowl part="front" machine={machine} side={side} />
        {sum !== null && <b className="scales-sum" style={{ top: bowl.depth * 0.36, fontSize: Math.min(Math.max(17, bowl.depth * 0.44), (bowl.width * 0.86) / ([...sum].length * 0.6 + 1.1)) }}><bdi>{sum}</bdi></b>}
      </span>
    </div>
  );
}
