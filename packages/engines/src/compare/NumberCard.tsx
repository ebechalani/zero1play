import type { CSSProperties } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Value } from './sides.ts';
import { Ball, type BallPaint } from './Things.tsx';
import { useSentences } from './useSentences.ts';

export interface NumberCardProps {
  side: 'left' | 'right';
  value: Value;
  room: { width: number; height: number };
  hasDots: boolean;
  /** Writes below a sum what it makes. */
  showsResult: boolean;
  look: 'idle' | 'right' | 'other';
  onTouch(card: HTMLElement): void;
}

/** A number or a sum on a tray, as large as it goes, and up to 20 with its dots. */
export function NumberCard({ side, value, room, hasDots, showsResult, look, onTouch }: NumberCardProps) {
  const { n } = useLocale();
  const words = useSentences();
  const text = words.written(value);
  const hasTwoLines = hasDots || value.sum !== null;
  /** A digit is a little more than half as wide as it is high, and a space takes less. */
  const ems = Math.max(1.5, [...text].reduce((sum, sign) => sum + (sign === ' ' ? 0.24 : sign === '.' || sign === ',' ? 0.3 : 0.62), 0));
  const letters = Math.min((room.width * 0.82) / ems, room.height * (hasTwoLines ? 0.46 : 0.62), 190);
  return (
    <button type="button" className="cmp-tray cmp-card" data-side={side} data-look={look} aria-label={words.name(value)} style={{ '--letters': `${letters}px` } as CSSProperties} {...usePress(onTouch)}>
      <span>
        <b className="cmp-number">{text}</b>
        {hasDots && <Dots count={value.value} paint={side === 'left' ? 'coral' : 'blue'} most={room} />}
        {value.sum && <b className="cmp-result" data-shown={showsResult || undefined}>= {n(value.value)}</b>}
      </span>
    </button>
  );
}

/** Rows of five, so that nobody has to count all of them. */
function Dots({ count, paint, most }: { count: number; paint: BallPaint; most: { width: number; height: number } }) {
  const rows = Math.max(2, Math.ceil(count / 5));
  const size = Math.min((most.width * 0.8) / 5.6, (most.height * 0.34) / rows, 44);
  return (
    <span className="cmp-dots" style={{ '--dot': `${size}px`, height: rows * size * 1.1 } as CSSProperties}>
      {Array.from({ length: count }, (_, i) => <Ball key={i} paint={paint} />)}
    </span>
  );
}
