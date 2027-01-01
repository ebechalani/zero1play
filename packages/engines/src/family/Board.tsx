import type { CSSProperties } from 'react';
import { Icon } from '@zero1/art';
import { FitText, UNKNOWN, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Face } from './Face.tsx';
import type { Person } from './families.ts';
import type { Box } from './room.ts';

export interface BoardProps {
  size: Box;
  /** The question stands above the words, beside the tree. */
  isTall: boolean;
  /** Whom the question is about. */
  faces: readonly { person: Person; look: 'asked' | 'asking' | 'me' }[];
  /** The question, or the answer in the end. */
  text: string;
  /** The way to the answer, once somebody asked for help. */
  way: string | null;
  isGlad: boolean;
  isReading: boolean;
  hear: { label: string; onPress(): void } | null;
}

/** The question on a white board. */
export function Board({ size, isTall, faces, text, way, isGlad, isReading, hear }: BoardProps) {
  const { t } = useLocale();
  const press = usePress<HTMLButtonElement>(() => hear?.onPress());
  const small = Math.min(size.height, size.width * 0.6);
  // Faces above the text need a high board.
  const isStacked = isTall && size.height > 124;
  return (
    <div className="fam-board" data-stacked={isStacked || undefined} data-narrow={(isTall && !isStacked) || undefined} data-glad={isGlad || undefined} style={{ width: size.width, height: size.height, '--s': `${small}px` } as CSSProperties}>
      {/* Beside a low tree there is only room for the words. */}
      {(!isTall || isStacked) && <span className="fam-board-faces">
        {faces.map(({ person, look }) => (
          <span key={person.id} className="fam-mini" data-look={look}>
            <Face someone={person} back={person.side} mood={isGlad ? 'laugh' : 'smile'} />
            {look === 'me' && <span className="fam-sign fam-star"><Icon name="star" /></span>}
            {look === 'asked' && !isGlad && <span className="fam-sign fam-what">{t(UNKNOWN)}</span>}
          </span>
        ))}
      </span>}
      <span className="fam-says" data-lines={way ? 2 : 1}>
        <FitText key={text} className="fam-text" data-spoken={isReading || undefined}>{text}</FitText>
        {way && <FitText key={way} className="fam-clue">{way}</FitText>}
      </span>
      {hear && (
        <button type="button" className="fam-hear" aria-label={hear.label} {...press}>
          <Icon name="sound" />
        </button>
      )}
    </div>
  );
}
