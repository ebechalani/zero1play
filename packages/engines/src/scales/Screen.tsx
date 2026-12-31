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

/** The largest letters with which both sides fit, on one line or on two. */
function sizeFor(left: readonly string[], right: readonly string[], width: number, height: number): number {
  const lettersOf = (terms: readonly string[]) => [...terms.join(' + ')].length;
  const longest = Math.max(...[...left, ...right].map((term) => [...term].length));
  const most = Math.max(lettersOf(left), lettersOf(right), 2);
  const [one, two] = [width / (most * LETTER), width / (Math.max(longest, most * 0.6) * LETTER)];
  return Math.floor(Math.max(Math.min(height * 0.72, one), Math.min((height * 0.92) / (2 * LINE), two)));
}

export function Screen({ machine: { width, foot }, left, right, difference }: ScreenProps) {
  const inner = width * 0.94 - foot * 0.36;
  const sign = foot * 0.72;
  const side = (inner - sign) / 2 - foot * 0.3;
  const size = sizeFor(left, right, side, foot * 0.62);
  return (
    <div className="scales-screen" dir="ltr" data-level={difference === 0 || undefined} style={{ width: inner, height: foot * 0.64, bottom: foot * 0.25, '--size': `${size}px`, '--sign': `${sign}px` } as CSSProperties} aria-hidden>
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
