import type { CSSProperties, ReactNode } from 'react';
import { Picture, usePress } from '@zero1/engine-sdk';
import type { Lang, Resource } from '@zero1/core';
import { useT } from '@zero1/i18n';
import { TALL, WELL } from './room.ts';
import { partsOf, reaches, written, type Part } from './shape.ts';
import { S } from './strings.ts';
import type { Letter } from './words.ts';

export const scriptOf = (lang: Lang) => (lang === 'ar' ? 'arabic' : 'latin');
export const tallOf = (lang: Lang) => TALL[scriptOf(lang)];

/** Width of a word with its wells, in the size of its letters. */
export function emsOf(parts: readonly Part[], lang: Lang, measure: (text: string) => number): number {
  return parts.reduce((sum, part) => sum + (part.kind === 'run' ? measure(part.text) : WELL[scriptOf(lang)]), 0);
}

interface BoardProps {
  letters: readonly Letter[];
  /** Places that are or were empty. */
  wells: readonly number[];
  filled: ReadonlySet<number>;
  /** The place that waits for the next letter. */
  next?: number;
  /** Places whose letter can be seen faintly. */
  faint?: (at: number) => boolean;
  /** Goes up when a letter did not fit: the waiting place shakes its head. */
  shake?: number;
  lang: Lang;
  /** Size of the letters, in pixels. */
  size: number;
  /** The word is complete: it closes ranks, and Arabic letters stand as they are written. */
  isWhole: boolean;
  label: string;
  /** Puts something around the content of a well, such as a target for letters. */
  wrap?(at: number, well: ReactNode): ReactNode;
}

/** A word on a wooden board, with carved places for the missing letters. */
export function Board({ letters, wells, filled, next, faint, shake = 0, lang, size, isWhole, label, wrap = (_, well) => well }: BoardProps) {
  return (
    <div className="le-board" data-whole={isWhole || undefined} style={{ '--letter': `${size}px`, '--tall': tallOf(lang), '--well': `${WELL[scriptOf(lang)]}em` } as CSSProperties}>
      <Twig />
      <div className="le-word" lang={lang} role="group" aria-label={label}>
        {isWhole ? (
          <span className="le-run le-whole">{written(letters, 0, letters.length - 1)}</span>
        ) : (
          partsOf(letters, wells).map((part) =>
            part.kind === 'run' ? (
              <span key={part.from} className="le-run">
                {part.text}
              </span>
            ) : (
              <Well key={part.at} part={part} isFilled={filled.has(part.at)} isNext={part.at === next} isFaint={faint?.(part.at) ?? false} isThere={(at) => filled.has(at) || !wells.includes(at)} shake={shake} wrap={wrap} />
            ),
          )
        )}
      </div>
    </div>
  );
}

/** Longer than any place is wide. What is too much is cut off. */
const LINE = '\u0640'.repeat(12);

/** The inside of a place for one letter. In Arabic the stroke runs through it from one neighbour to the other. */
export function WellFace({ part, isFilled, isFaint, isThere }: { part: Extract<Part, { kind: 'well' }>; isFilled: boolean; isFaint: boolean; isThere(at: number): boolean }) {
  const reach = isFilled || isFaint ? { before: part.joinsBefore, next: part.joinsNext } : reaches(part, isThere);
  return (
    <>
      {reach.before && <i className="le-line" aria-hidden>{LINE}</i>}
      <b data-sign>{isFilled || isFaint ? part.text : null}</b>
      {reach.next && <i className="le-line" aria-hidden>{LINE}</i>}
    </>
  );
}

interface WellProps {
  part: Extract<Part, { kind: 'well' }>;
  isFilled: boolean;
  isNext: boolean;
  isFaint: boolean;
  isThere(at: number): boolean;
  shake: number;
  wrap(at: number, well: ReactNode): ReactNode;
}

function Well({ part, isFilled, isNext, isFaint, isThere, shake, wrap }: WellProps) {
  return (
    <span className="le-well" data-at={part.at} data-filled={isFilled || undefined} data-next={isNext || undefined} data-faint={(!isFilled && isFaint) || undefined}>
      {wrap(
        part.at,
        <span key={isNext ? shake : 'still'} className="le-face" data-shake={(isNext && shake > 0) || undefined}>
          <WellFace part={part} isFilled={isFilled} isFaint={isFaint} isThere={isThere} />
        </span>,
      )}
    </span>
  );
}

/** Two leaves on the board: it was a tree once. */
const Twig = () => (
  <svg className="le-twig" viewBox="0 0 60 44" aria-hidden="true">
    <path d="M30 44c-1-9 0-17 4-25" fill="none" stroke="#8E5A34" strokeWidth="5" strokeLinecap="round" />
    <path d="M32 27C20 28 9 22 6 9c13-3 25 4 26 18Z" fill="#5CC45A" />
    <path d="M32 27C24 21 16 15 6 9c13-3 25 4 26 18Z" fill="#8EDB72" />
    <path d="M34 21C33 9 41 0 55 1c1 12-8 21-21 20Z" fill="#2E9E5B" />
    <path d="M34 21C40 13 47 6 55 1 41 0 33 9 34 21Z" fill="#5CC45A" />
  </svg>
);

interface PictureButtonProps {
  resource: Resource | undefined;
  size: number;
  isHappy: boolean;
  onPress(): void;
}

/** The picture of the word. A touch says it. */
export function PictureButton({ resource, size, isHappy, onPress }: PictureButtonProps) {
  const t = useT();
  const press = usePress<HTMLButtonElement>(onPress);
  return (
    <button
      type="button"
      className="le-picture"
      data-happy={isHappy || undefined}
      style={{ '--size': `${size}px` } as CSSProperties}
      aria-label={`${t(resource?.name)}. ${t(S.listen)}`}
      // The next letter of a real keyboard must not press it again.
      onMouseDown={(event) => event.preventDefault()}
      {...press}
    >
      <Picture resource={resource} alt="" />
    </button>
  );
}
