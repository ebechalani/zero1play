import type { CSSProperties } from 'react';
import { usePress, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SudokuRound } from './logic.ts';
import type { Room } from './room.ts';
import { Sign, useNames } from './Sign.tsx';
import { S } from './strings.ts';

/** Stands for the eraser wherever a sign is in the hand. */
export const ERASER = 0;

interface TrayProps {
  size: number;
  looks: Pick<SudokuRound, 'signs' | 'items'>;
  resource: StageEnv['resource'];
  room: Room;
  /** The sign that waits for a square. */
  held: number | null;
  /** This one belongs into the square that a hint shows. */
  glowing: number | null;
  /** Signs that lie in every row already. */
  complete: ReadonlySet<number>;
  isInviting: boolean;
  hasEraser: boolean;
  hasPencil: boolean;
  isPencil: boolean;
  onSign(sign: number): void;
  onPencil(): void;
}

/** The signs to choose from, the eraser and the pencil. */
export function Tray({ size, looks, resource, room, held, glowing, complete, isInviting, hasEraser, hasPencil, isPencil, onSign, onPencil }: TrayProps) {
  const { t } = useLocale();
  const nameOf = useNames(looks, resource);
  const press = usePress<HTMLButtonElement>((button) => onSign(Number(button.dataset.sign)));
  const pencil = usePress(onPencil);
  return (
    <div
      className="sd-tray"
      dir="ltr"
      role="group"
      aria-label={t(S.signs)}
      data-signs={looks.signs}
      data-pencil={isPencil || undefined}
      style={{ '--b': `${room.button}px`, left: room.signs.x, top: room.signs.y, width: room.signs.width, '--across': room.across } as CSSProperties}
    >
      {Array.from({ length: size }, (_, i) => i + 1).map((sign) => (
        <button
          key={sign}
          type="button"
          className="sd-button"
          data-sign={sign}
          data-complete={complete.has(sign) || undefined}
          data-glowing={glowing === sign || undefined}
          data-inviting={isInviting || undefined}
          aria-pressed={held === sign}
          aria-label={nameOf(sign)}
          aria-keyshortcuts={String(sign)}
          style={{ '--wave': sign } as CSSProperties}
          {...press}
        >
          <Sign sign={sign} looks={looks} resource={resource} />
        </button>
      ))}
      {hasPencil && (
        <button type="button" className="sd-button" data-tool="pencil" aria-pressed={isPencil} aria-label={t(S.pencil)} {...pencil}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g transform="rotate(42 50 50)">
              <rect x="38" y="12" width="24" height="14" rx="6" fill="#ff8fbc" />
              <rect x="38" y="22" width="24" height="6" fill="#c3cfec" />
              <path d="M38 28H62V68H38Z" fill="#fbbf24" />
              <path d="M38 28H46V68H38Z" fill="#ffe08a" />
              <path d="M54 28H62V68H54Z" fill="#f08c1a" />
              <path d="M38 67H62L50 90Z" fill="#ffe9c2" />
              <path d="M45.6 81.6H54.4L50 90Z" fill="#1e2a5a" stroke="#1e2a5a" strokeWidth="2" strokeLinejoin="round" />
            </g>
          </svg>
        </button>
      )}
      {hasEraser && (
        <button type="button" className="sd-button" data-tool="eraser" data-sign={ERASER} aria-pressed={held === ERASER} aria-label={t(S.eraser)} {...press}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g transform="rotate(-32 50 50)">
              <rect x="16" y="37" width="68" height="34" rx="11" fill="#1b46b8" />
              <rect x="16" y="32" width="68" height="34" rx="11" fill="#5b93ff" />
              <path d="M27 32H42V66H27A11 11 0 0 1 16 55V43A11 11 0 0 1 27 32Z" fill="#fff" />
              <path d="M16 55A11 11 0 0 0 27 66H42V71H27A11 11 0 0 1 16 60Z" fill="#cdd8f3" />
              <path d="M49 40H72" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
            </g>
          </svg>
        </button>
      )}
    </div>
  );
}
