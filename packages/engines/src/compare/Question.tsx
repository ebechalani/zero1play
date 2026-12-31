import { usePress } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { S } from './strings.ts';

/** Two heaps, and one of them is meant: the high one or the low one. */
function Heaps({ ask }: { ask: 'more' | 'less' }) {
  const heap = (x: number, balls: [number, number][], isMeant: boolean) => (
    <g transform={`translate(${x} 0)`} className="cmp-heap" data-meant={isMeant || undefined}>
      {balls.map(([dx, dy]) => (
        <g key={`${dx} ${dy}`} transform={`translate(${dx} ${dy})`}>
          <circle r="8" fill={isMeant ? '#E07A16' : '#A3B0DC'} />
          <circle cx="-.6" cy="-.9" r="7" fill={isMeant ? '#FFC93C' : '#D3DBF4'} />
          <ellipse cx="-2.8" cy="-3.6" rx="2" ry="1.2" transform="rotate(-34 -2.8 -3.6)" fill="#fff" opacity=".9" />
        </g>
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 96 60" className="cmp-heaps" aria-hidden>
      {heap(28, [[-16, 48], [0, 48], [16, 48], [-8, 34], [8, 34], [0, 20]], ask === 'more')}
      {heap(78, [[0, 48]], ask === 'less')}
      <path className="cmp-heap-arrow" d={ask === 'more' ? 'M21 1h14l-7 8Z' : 'M71 29h14l-7 8Z'} fill="#E0455A" stroke="#E0455A" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

/** What we found out, in words. A touch reads it once more. */
export const Finding = ({ text, onTouch }: { text: string; onTouch(): void }) => (
  <button type="button" className="cmp-board" data-found dir="auto" {...usePress(onTouch)}>{text}</button>
);

/** What is looked for: a picture and a word. */
export function Question({ ask, onTouch }: { ask: 'more' | 'less'; onTouch(): void }) {
  const t = useT();
  return (
    <button type="button" className="cmp-board" data-ask={ask} dir="auto" {...usePress(onTouch)}>
      <Heaps ask={ask} />
      <span>{t(ask === 'more' ? S.more : S.fewer)}</span>
    </button>
  );
}
