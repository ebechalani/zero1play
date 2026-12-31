// Cakes, bars and numbers for paper: thin lines, and grey instead of colours.
import type { CSSProperties } from 'react';
import { AnswerBox } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { splitTenths, type Look } from './amounts.ts';
import { CAKE, CHOCOLATE, FLOWER, PANES, partsOf, VIEW } from './shapes.ts';
import { pointOf } from './words.ts';

export function PaperWhole({ look, parts, isGrey, height }: { look: Look; parts: number; isGrey(part: number): boolean; height: number }) {
  const [w, h] = VIEW[look];
  return (
    <svg className="fx-paper-whole" viewBox={`-2 -2 ${w + 4} ${h + 4}`} style={{ height: `${height}mm`, width: `${(height * (w + 4)) / (h + 4)}mm` }} aria-hidden>
      {look === 'cake' && <circle cx={CAKE.x} cy={CAKE.y} r={CAKE.r + 9} />}
      {look === 'chocolate' && <rect x={CHOCOLATE.x - 7} y={CHOCOLATE.y - 7} width={CHOCOLATE.width + 14} height={CHOCOLATE.height + 14} rx="10" />}
      {look === 'window' && (
        <>
          <rect x={PANES.x - 12} y={PANES.y - 12} width={PANES.width + 24} height={PANES.height + 22} rx="10" />
          <path d="M22 6H178L190 27H10ZM6 176H194V190H6Z" />
        </>
      )}
      {look === 'flower' && <path d={`M${FLOWER.x} 110V210M${FLOWER.x} 204C78 206 58 200 48 184 72 178 92 186 ${FLOWER.x} 204C122 206 142 200 152 184 128 178 108 186 ${FLOWER.x} 204`} />}
      {partsOf(look, parts).map(({ d }, i) => <path key={i} d={d} data-grey={isGrey(i) || undefined} />)}
      {look === 'flower' && <circle cx={FLOWER.x} cy={FLOWER.y} r={FLOWER.heart} />}
    </svg>
  );
}

/** Bars with ten slices each. `grey` slices are there, `light` ones come after them, and the rest is empty. */
export function PaperBars({ bars, grey, light = 0, crossed = 0, width, isTall = false }: { bars: number; grey: number; light?: number; crossed?: number; width: number; isTall?: boolean }) {
  return (
    <span className="fx-paper-bars" data-columns={bars > 3 && !isTall ? 2 : 1} aria-hidden>
      {Array.from({ length: bars }, (_, bar) => (
        <svg key={bar} viewBox="-1 -1 202 34" style={{ width: `${width}mm`, height: `${(width * 34) / 202}mm` }}>
          {Array.from({ length: 10 }, (_, i) => {
            const at = bar * 10 + i;
            return (
              <g key={i}>
                <rect x={i * 20} width="20" height="32" rx="3" data-grey={at < grey || undefined} data-light={(at >= grey && at < grey + light) || undefined} />
                {at < grey && at >= grey - crossed && <path d={`M${i * 20 + 4} 5L${i * 20 + 16} 27M${i * 20 + 16} 5L${i * 20 + 4} 27`} />}
              </g>
            );
          })}
        </svg>
      ))}
    </span>
  );
}

const Box = ({ size, children }: { size: number; children: string }) => <AnswerBox size={size} style={{ '--piece-w': `${size * 1.15}mm` } as CSSProperties}>{children}</AnswerBox>;

export function EmptyFraction({ above, below }: { above: number; below: number }) {
  const { n } = useLocale();
  return (
    <span className="fx-frac fx-paper-empty" dir="ltr">
      <Box size={12}>{n(above)}</Box>
      <i />
      <Box size={12}>{n(below)}</Box>
    </span>
  );
}

export function EmptyDecimal({ tenths }: { tenths: number }) {
  const locale = useLocale();
  const { wholes, slices } = splitTenths(tenths);
  return (
    <span className="fx-paper-decimal" dir="ltr">
      <Box size={11}>{locale.n(wholes)}</Box>
      <b>{pointOf(locale)}</b>
      <Box size={11}>{locale.n(slices)}</Box>
    </span>
  );
}
