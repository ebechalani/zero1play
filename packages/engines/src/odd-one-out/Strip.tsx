import type { CSSProperties } from 'react';
import { Drawing, Icon } from '@zero1/art';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Room } from './layout.ts';
import { Look } from './Place.tsx';
import { TASK, TASK_UPRIGHT } from './signs.ts';
import { S } from './strings.ts';
import type { Riddle } from './useRiddle.ts';

interface StripProps {
  room: Room;
  /** `null` until somebody asks for a hint. */
  sign: Riddle['sign'] | null;
  isHidden: boolean;
  sounds: { isHeard: boolean; again(): void } | null;
}

/** Shows without words what the game is about: three hold together, and one does not. With a hint it shows where to look. */
export function Strip({ room: { strip }, sign, isHidden, sounds }: StripProps) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(() => sounds?.again());
  const { x, y, width, height, isUpright } = strip;
  return (
    <div className="odd-strip" data-upright={isUpright || undefined} data-hidden={isHidden || undefined} style={{ left: x, top: y, width, height, '--band': `${isUpright ? width : height}px` } as CSSProperties}>
      {sounds && (
        <button type="button" className="odd-speaker" data-heard={sounds.isHeard || undefined} aria-label={t(S.listen)} disabled={isHidden} {...press}>
          <Icon name="sound" />
        </button>
      )}
      {sign ? <span className="odd-sign" key="sign"><Look {...sign} /></span> : !sounds && <Drawing svg={isUpright ? TASK_UPRIGHT : TASK} className="odd-task" />}
    </div>
  );
}
