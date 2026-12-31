import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import { RoundButton } from '@zero1/ui';
import type { Plan } from './layout.ts';
import type { Placed } from './parts.ts';
import { S } from './strings.ts';

interface ToolsProps {
  box: NonNullable<Plan['tools']>;
  /** The part that was touched last. */
  part: Placed | undefined;
  onTurn(part: Placed): void;
  onAway(part: Placed): void;
  /** Only where somebody builds freely. */
  onUndo?: () => void;
  canUndo?: boolean;
  onDone?: () => void;
}

/** What can be done with the part that was touched last. */
export function Tools({ box, part, onTurn, onAway, onUndo, canUndo = false, onDone }: ToolsProps) {
  const { t } = useLocale();
  const size = (share: number) => ({ '--cap': `${Math.round(box.size * share)}px`, '--lip': `${Math.round(box.size * share * 0.09)}px` }) as CSSProperties;
  return (
    <div className="ci-tools" style={{ left: box.x, top: box.y, width: box.width, height: box.height, gridTemplateColumns: `repeat(${box.cols}, 1fr)` }}>
      <i className="z1-stage-tray ci-tray" />
      {onUndo && <RoundButton icon="undo" color="white" label={t(S.undo)} disabled={!canUndo} onClick={onUndo} style={size(0.88)} />}
      <RoundButton icon="turn-right" color="yellow" label={t(S.turn)} disabled={!part} onClick={() => part && onTurn(part)} style={size(0.88)} />
      <RoundButton icon="trash" color="white" label={t(S.away)} disabled={!part} onClick={() => part && onAway(part)} style={size(0.88)} />
      {onDone && <RoundButton icon="check" color="leaf" label={t(S.done)} onClick={onDone} style={size(1)} />}
    </div>
  );
}
