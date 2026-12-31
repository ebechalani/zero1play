import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { Icon, type IconName } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { usePress } from '../shared/press.ts';
import { S } from '../strings.ts';
import { paintProps, type Paint } from './paint.ts';
import './pieces.css';

/**
 * - `selected`: chosen, or in somebody's hand
 * - `correct`: this was right
 * - `retry`: not this one, try again
 * - `hint`: look here
 * - `disabled`: not available now
 * - `matched`: done, it stays on the table but steps back
 */
export type PieceState = 'idle' | 'selected' | 'correct' | 'retry' | 'hint' | 'disabled' | 'matched';

/** Every state has a sign, so nobody needs to tell colours apart. */
const SIGNS: Partial<Record<PieceState, IconName>> = { correct: 'check', retry: 'restart', hint: 'hint', matched: 'check' };
const WORDS = { selected: S.chosen, correct: S.correct, retry: S.retry, hint: S.hint, matched: S.matched } as const;

/** What a piece around it knows, such as a drag: the tile shows it without being told. */
export const PieceStateContext = createContext<PieceState>('idle');

export interface TileProps {
  state?: PieceState;
  /** Makes the tile a button. Leave it out inside a `DragPiece`, which listens itself. The element is there for `api.sparkle`. */
  onPress?(tile: HTMLElement): void;
  /** Pixels: the width of a square, or both sides. A grid around the tile sets it otherwise. */
  size?: number | { width: number; height: number };
  /** Colour of the vinyl. White lets a picture shine. */
  paint?: Paint;
  /** What a screen reader says, when the content does not speak for itself. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Anything, for example an `Icon`, which gets a fitting size. For pictures, words and numbers there are special tiles. */
  children?: ReactNode;
}

export const sizeStyle = (size: TileProps['size']): CSSProperties | undefined =>
  size === undefined
    ? undefined
    : ({ '--piece-w': `${typeof size === 'number' ? size : size.width}px`, '--piece-h': `${typeof size === 'number' ? size : size.height}px` } as CSSProperties);

/** The body of every piece: a vinyl tile that can be pressed, chosen, right, and done. */
export function Tile({ state: own = 'idle', onPress, size, paint = 'white', label, className, style, children }: TileProps) {
  const { t, listOf } = useLocale();
  const around = useContext(PieceStateContext);
  const state = own === 'idle' ? around : own;
  const sign = SIGNS[state];
  const still = state === 'disabled' || state === 'matched' || state === 'correct';
  const press = usePress<HTMLButtonElement>((tile) => !still && onPress?.(tile));
  const color = paintProps(paint);
  const attributes = {
    ...color,
    className: cx('z1-paint z1-tile', className),
    'data-state': state,
    style: { ...color.style, ...sizeStyle(size), ...style },
  };
  const content = (
    <>
      <span className="z1-tile-cap">{children}</span>
      {/* The key restarts the entrance when one sign follows another. */}
      {sign && <Icon key={sign} name={sign} className="z1-tile-sign" />}
      {state in WORDS && <span className="sr-only">, {t(WORDS[state as keyof typeof WORDS])}</span>}
    </>
  );
  if (!onPress) return <span {...attributes} role={label ? 'group' : undefined} aria-label={label}>{content}</span>;
  return (
    <button
      type="button"
      {...attributes}
      aria-label={label && listOf([label, ...(state in WORDS ? [t(WORDS[state as keyof typeof WORDS])] : [])])}
      aria-pressed={state === 'selected' || undefined}
      // Not `disabled`: a piece that was just pressed would lose the focus, and with it the place of the reader.
      aria-disabled={still || undefined}
      {...press}
    >
      {content}
    </button>
  );
}
