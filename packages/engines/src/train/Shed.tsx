// The shed with all wagons. Its door is closed as long as the train stands in the station, and the signal is on its roof.
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { AROUND, EDGE, TALL, type Room } from './plan.ts';
import { S } from './strings.ts';

interface ShedProps {
  room: Room;
  ids: readonly string[];
  isOpen: boolean;
  /** Whether the signal lets the train go. Later it brings it back. */
  isGreen: boolean;
  /** The signal waits, and nothing else has to be done. */
  isReady: boolean;
  isDone: boolean;
  glowing: string | undefined;
  onSignal(): void;
  /** The wagon, or nothing when it has left. */
  children(id: string): ReactNode;
}

export function Shed({ room: { choice, cols, lines, roof, lamp }, ids, isOpen, isGreen, isReady, isDone, glowing, onSignal, children }: ShedProps) {
  const { t } = useLocale();
  const press = usePress(onSignal);
  const hall = lines * choice * (TALL + 2 * AROUND) + 2 * EDGE;
  // In the beginning the signal is the only thing to do, so it is large and in the middle of the door.
  const large = Math.min(2.1, (hall * 0.78) / lamp);
  const style = { '--u': `${choice}px`, '--roof': `${roof}px`, '--lamp': `${lamp}px`, '--hall': `${hall}px`, '--large': Math.max(1, large) } as CSSProperties;
  return (
    <div className="train-shed" data-open={isOpen || undefined} data-done={isDone || undefined} style={style}>
      <div className="train-roof" aria-hidden />
      <button type="button" className="train-signal" data-green={isGreen || undefined} data-ready={isReady || undefined} aria-label={t(isGreen ? S.go : S.again)} aria-disabled={!isReady || undefined} {...press}>
        <span>
          <Icon name={isGreen ? 'play' : 'eye'} />
        </span>
      </button>
      <div className="train-hall">
        <div role="group" aria-label={t(S.shed)} className="train-choices" inert={!isOpen} style={{ gridTemplateColumns: `repeat(${cols}, max-content)` }}>
          {ids.map((id) => (
            <span key={id} className="train-slot" data-choice={id} data-glow={id === glowing || undefined}>
              {children(id)}
            </span>
          ))}
        </div>
        <div className="train-door" aria-hidden />
      </div>
    </div>
  );
}
