// Toy money: coins of soft vinyl and short thick notes. Drawn with style sheets, so there are no files to load.
import type { CSSProperties } from 'react';
import { cx } from '@zero1/ui';
import { isNote, SYSTEMS, type Money } from './money.ts';
import type { MoneyWords } from './words.ts';
import './shop.css';

type Look = readonly [light: string, base: string, deep: string, shade: string];
const LOOKS = {
  copper: ['#ffd2ac', '#f0935a', '#c8612c', '#8f3d17'],
  gold: ['#fff0b0', '#ffcf4d', '#e79a1b', '#a8610a'],
  silver: ['#ffffff', '#d3dcf3', '#94a2cf', '#5c6a9f'],
  coral: ['#ffc9c1', '#ff7f7a', '#de4a5c', '#9c2650'],
  turquoise: ['#b2f3ea', '#35ccba', '#0f9589', '#0a626c'],
  yellow: ['#ffeeb0', '#ffc93f', '#ee921a', '#a85a0c'],
  purple: ['#e2d4ff', '#a37cfa', '#7143dd', '#45249a'],
  blue: ['#c3d8ff', '#5e92ff', '#2857d0', '#1c3390'],
  pink: ['#ffd9e9', '#ff9ac4', '#e2609d', '#9f3575'],
  leaf: ['#d6f2a8', '#77d066', '#37a35b', '#1b7053'],
  orange: ['#ffdcb8', '#ffa556', '#e9742a', '#a8451a'],
  slate: ['#eef3ff', '#b9c7ea', '#8393c6', '#4f5d95'],
} as const satisfies Record<string, Look>;
type Color = keyof typeof LOOKS;

/** Every value has a colour of its own, from the smallest to the largest. */
const COLORS: Record<Money, readonly Color[]> = {
  play: ['coral', 'turquoise', 'yellow', 'purple', 'blue', 'pink'],
  euro: ['copper', 'gold', 'gold', 'gold', 'silver', 'gold', 'slate', 'coral', 'blue', 'orange', 'leaf'],
  dollar: ['silver', 'silver', 'silver', 'leaf', 'purple', 'orange', 'turquoise', 'pink', 'blue'],
  lira: ['turquoise', 'pink', 'yellow', 'coral', 'blue', 'leaf'],
};
/** Coins grow with their value. Seen from the largest one. */
const SIZES: Record<Money, readonly number[]> = {
  play: [0.84, 0.87, 0.9, 0.94, 0.97, 1],
  euro: [0.8, 0.82, 0.87, 0.92, 0.94, 1],
  dollar: [0.86, 0.8, 0.96],
  lira: [],
};

/** How wide a note is, compared with its height. */
export const NOTE = 1.62;
export const widthOf = (money: Money, value: number) => (isNote(money, value) ? NOTE : 1);

const lookOf = (money: Money, value: number): Look => LOOKS[COLORS[money][SYSTEMS[money].values.indexOf(value)] ?? 'gold'];
/** One euro is golden outside and silver inside, and two euros are the other way round. */
const heartOf = (money: Money, value: number): Look | null => (money !== 'euro' ? null : value === 100 ? LOOKS.gold : value === 200 ? LOOKS.silver : null);

export interface PieceProps {
  money: Money;
  value: number;
  /** Pixels: the height of the place it lies in. Style sheets can set `--m` instead. */
  size?: number;
  words: Pick<MoneyWords, 'onPiece'>;
  className?: string;
}

export function Piece({ money, value, size, words, className }: PieceProps) {
  const [light, base, deep, shade] = lookOf(money, value);
  const { number, sign } = words.onPiece(value);
  const isPaper = isNote(money, value);
  const rim = heartOf(money, value);
  const style = {
    ...(size !== undefined && { '--m': `${size}px` }),
    '--light': light, '--base': base, '--deep': deep, '--shade': shade,
    ...(rim && { '--rim-light': rim[0], '--rim-base': rim[1], '--rim-deep': rim[2] }),
    '--grow': SIZES[money][SYSTEMS[money].values.indexOf(value)] ?? 1,
    // Long numbers are smaller. A digit is a little more than half as wide as it is high.
    '--digits': [...number].length,
  } as CSSProperties;
  return (
    <span className={cx('shop-piece', className)} data-kind={isPaper ? 'note' : 'coin'} data-long={[...number].length > 3 || undefined} style={style} aria-hidden>
      <span className="shop-piece-face">
        {isPaper && <><i /><i /></>}
        <b>{number}</b>
        {sign && <small>{sign}</small>}
      </span>
    </span>
  );
}
