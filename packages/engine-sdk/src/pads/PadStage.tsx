import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useT } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import { useStageSize } from '../shared/useStageSize.ts';
import { FoldContext, mayFold, setFolded, useFolded } from './fold.ts';
import { PadRoomContext } from './PadBoard.tsx';
import './pads.css';
import { placePad } from './room.ts';
import { P } from './strings.ts';

export interface PadStageProps {
  /** A `Keyboard` or a `NumberPad`. */
  pad: ReactNode;
  kind: 'keyboard' | 'numbers';
  /** How much of the height the pad may take below the game. Default 0.46 for a keyboard, 0.42 for numbers. */
  share?: number;
  /** Whether a keyboard can be put away by those who have a real one. Default true. */
  canFold?: boolean;
  /** The game. It gets a box with a size of its own, so `useStageSize` and `FitPieces` work inside. */
  children: ReactNode;
}

/** Pixels that the case is thicker than its keys need. The style sheet leaves them free below the pad. */
const EDGE = 8;

/** A game with a pad: below it, or beside it where the stage is low. */
export function PadStage({ pad, kind, share, canFold = true, children }: PadStageProps) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(ref);
  const [isFoldable] = useState(mayFold);
  const isAway = useFolded() && kind === 'keyboard' && canFold && isFoldable;
  const { side, room } = useMemo(() => placePad({ width, height: Math.max(0, height - EDGE) }, kind, share), [width, height, kind, share]);
  const fold = kind === 'keyboard' && canFold && isFoldable ? () => setFolded(true) : null;
  return (
    <div ref={ref} className="z1-pad-stage" data-side={side}>
      {/* The game is there from the beginning, so that it can measure its box in its first effect. */}
      <div className="z1-pad-game">{children}</div>
      {width > 0 &&
        (isAway ? (
          <RoundButton icon="keyboard" label={t(P.unfold)} color="white" className="z1-pad-unfold" onClick={() => setFolded(false)} />
        ) : (
          <PadRoomContext value={room}>
            <FoldContext value={fold}>{pad}</FoldContext>
          </PadRoomContext>
        ))}
    </div>
  );
}
