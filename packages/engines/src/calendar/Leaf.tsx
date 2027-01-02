import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { FitText, UNKNOWN, usePress } from '@zero1/engine-sdk';
import { S } from './strings.ts';
import type { CalendarWords } from './useWords.ts';

interface LeafProps {
  /** Above: a month or a day of the week. */
  top: ReactNode;
  /** The large number, or what is looked for. */
  children: ReactNode;
  season: number;
  /** Second of five: the dots show it to those who do not read yet. */
  rank?: number;
  isDone: boolean;
  words: CalendarWords;
  label: string;
  onListen(): void;
}

const DOTS = [1, 2, 3, 4, 0];

/** A leaf of a small calendar that says what is looked for. Whoever touches it hears the question. */
export function Leaf({ top, children, season, rank, isDone, words: { t }, label, onListen }: LeafProps) {
  const press = usePress<HTMLButtonElement>(onListen);
  return (
    <button type="button" className="cal-leaf" data-season={season} data-done={isDone || undefined} aria-label={t(S.listen, { text: t(label) })} {...press}>
      <span className="cal-leaf-top"><FitText>{top}</FitText></span>
      <span className="cal-leaf-main">
        <FitText>{children}</FitText>
        {rank !== undefined && <span className="cal-dots" aria-hidden>{DOTS.map((dot) => <i key={dot} data-on={dot === rank || undefined} />)}</span>}
      </span>
      <Icon name="sound" className="cal-leaf-sound" />
    </button>
  );
}

export const Unknown = ({ words: { t } }: { words: CalendarWords }) => <b className="cal-unknown">{t(UNKNOWN)}</b>;
