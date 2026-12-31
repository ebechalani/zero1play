// The screen in the foot: what lies on both sides as a sum, and between them the sign that fits.
import type { CSSProperties } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Machine } from './layout.ts';

export interface ScreenProps {
  machine: Machine;
  left: readonly string[];
  right: readonly string[];
  /** Positive when the right side is heavier. */
  difference: number;
}

/** Width of a letter, compared with its height, and the room between two lines. */
const LETTER = 0.58;
const LINE = 1.12;

/** Letters should not be smaller than this, in pixels. */
const READABLE = 22;
const lettersOf = (terms: readonly string[]) => [...terms.join(' + ')].length;

/** The largest letters with which a side fits, on one line or on two. */
function sizeFor(terms: readonly string[], width: number, height: number): number {
  const letters = Math.max(lettersOf(terms), 2);
  const longest = Math.max(...terms.map((term) => [...term].length)) + 2;
  const [one, two] = [width / (letters * LETTER), width / (Math.max(longest, letters * 0.58) * LETTER)];
  return Math.floor(Math.max(Math.min(height * 0.72, one), Math.min((height * 0.96) / (2 * LINE), two)));
}

export function Screen({ machine: { width, foot }, left, right, difference }: ScreenProps) {
  const inner = width * 0.94 - foot * 0.36;
  const sign = foot * 0.72;
  const room = inner - sign - foot * 0.3;
  const sizeWith = (share: number) => Math.min(sizeFor(left, room * share, foot * 0.62), sizeFor(right, room * (1 - share), foot * 0.62));
  // The sign stands in the middle, unless one long side needs more room.
  const shares = sizeWith(0.5) >= READABLE ? [0.5] : [0.5, 0.42, 0.34, 0.27];
  const share = shares.reduce((best, share) => (sizeWith(share) > sizeWith(best) ? share : best));
  return (
    <div className="scales-screen" dir="ltr" data-level={difference === 0 || undefined} style={{ width: inner, height: foot * 0.64, bottom: foot * 0.25, gridTemplateColumns: `${share}fr ${sign}px ${1 - share}fr`, '--size': `${sizeWith(share)}px`, '--sign': `${sign}px` } as CSSProperties} aria-hidden>
      <Side terms={left} />
      <b key={Math.sign(difference)} className="scales-sign">{difference === 0 ? '=' : difference > 0 ? '<' : '>'}</b>
      <Side terms={right} />
    </div>
  );
}

function Side({ terms }: { terms: readonly string[] }) {
  const { dir } = useLocale();
  return (
    <span className="scales-side">
      {terms.map((term, i) => (
        <span key={i} className="scales-term">{i > 0 && <i>+</i>}<bdi dir={dir}>{term}</bdi></span>
      ))}
    </span>
  );
}
