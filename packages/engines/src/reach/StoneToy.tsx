import type { CSSProperties, ReactNode } from 'react';
import { useLocale } from '@zero1/i18n';
import type { Stone } from './table.ts';
import type { Sign } from './stones.ts';

/** No two neighbours have the same shape. */
const SHAPES = ['54% 46% 48% 52% / 50% 54% 46% 50%', '46% 54% 52% 48% / 54% 47% 53% 46%', '52% 48% 45% 55% / 46% 52% 48% 54%', '48% 52% 55% 45% / 52% 46% 54% 48%', '50% 50% 47% 53% / 48% 50% 50% 52%'];

/** A smooth pebble with a number. One that was melted from two still shows both colours. */
export function StoneToy({ stone: { value, paint, mix, home }, glow, wobbles }: { stone: Pick<Stone, 'value' | 'paint' | 'mix' | 'home'>; glow?: boolean; wobbles?: boolean }) {
  const { n } = useLocale();
  return (
    <span className="rc-stone z1-paint" data-paint={paint} data-glow={glow || undefined} data-wobbles={wobbles || undefined} style={{ '--pebble': SHAPES[home % SHAPES.length] } as CSSProperties}>
      <span className="rc-stone-body">
        {mix && <i className="z1-paint" data-paint={mix} />}
        <b data-digits={String(value).length}>{n(value)}</b>
      </span>
    </span>
  );
}

const STROKES: Record<Sign, ReactNode> = {
  plus: <path d="M-5 0H5M0-5V5" />,
  minus: <path d="M-5 0H5" />,
  times: <path d="M-3.8-3.8 3.8 3.8M3.8-3.8-3.8 3.8" />,
  divided: <path d="M-5 0H5M0-4.9V-4.9M0 4.9V4.9" />,
};
export const SignMark = ({ sign }: { sign: Sign }) => (
  <svg className="rc-mark" viewBox="-8 -8 16 16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden>
    {STROKES[sign]}
  </svg>
);
