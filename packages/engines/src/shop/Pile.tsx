import { useRef } from 'react';
import { useStageSize } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { pack } from './layout.ts';
import type { Money } from './money.ts';
import { Piece, widthOf } from './Piece.tsx';
import type { MoneyWords } from './words.ts';

/** Money that only lies there to be looked at, as large as its box allows. */
export function Pile({ money, values, words, max = 120 }: { money: Money; values: readonly number[]; words: MoneyWords; max?: number }) {
  const { dir } = useLocale();
  const box = useRef<HTMLSpanElement>(null);
  const { width, height } = useStageSize(box);
  const { size, spots } = pack({ widths: values.map((value) => widthOf(money, value)), width, height, max, isRtl: dir === 'rtl' });
  return (
    <span ref={box} className="shop-pile">
      {width > 0 && values.map((value, i) => (
        <span key={i} style={{ left: spots[i].x, top: spots[i].y }}><Piece {...{ money, value, size, words }} /></span>
      ))}
    </span>
  );
}
