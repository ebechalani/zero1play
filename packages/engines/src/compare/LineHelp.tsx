import { lineAround, marksOf } from './line.ts';
import { hundredths, type Value } from './sides.ts';
import { useSentences } from './useSentences.ts';

/** Both numbers on a piece of the number line: whoever stands further on is bigger. */
export function LineHelp({ left, right, width, height }: { left: Value; right: Value; width: number; height: number }) {
  const { digits } = useSentences();
  const part = lineAround(left, right);
  const inset = 34;
  const x = (value: number) => inset + ((value - part.from) / (part.to - part.from)) * (width - 2 * inset);
  const [small, big] = [height * 0.25, height * 0.34];
  const y = height * 0.62;
  const write = (value: number) => digits(value % 100 === 0 ? { value: value / 100, per: 1 } : value % 10 === 0 ? { value: value / 10, per: 10 } : { value, per: 100 });
  const [a, b] = [x(hundredths(left)), x(hundredths(right))];
  // Neighbours lean to different sides, so that both can be read.
  const wide = big * (0.35 + 0.31 * Math.max(digits(left).length, digits(right).length));
  const push = Math.max(0, (2 * wide + 6 - Math.abs(a - b)) / 2);
  const lean = a <= b ? -push : push;
  const label = (at: number) => Math.min(width - wide - 2, Math.max(wide + 2, at));
  return (
    <svg className="cmp-line" width={width} height={height} aria-hidden>
      <rect x="1" y={y - height * 0.1} width={width - 2} height={height * 0.47} rx={height * 0.16} className="cmp-line-board" />
      <path d={`M14 ${y + height * 0.05}H${width - 14}`} className="cmp-line-ink" />
      {marksOf(part).map((mark, i, all) => (
        <g key={mark}>
          <path d={`M${x(mark)} ${y}v${height * 0.1}`} className="cmp-line-ink" />
          {(all.length <= 7 || i % (width < 420 ? 5 : 1) === 0) && <text x={x(mark)} y={y + height * 0.32} fontSize={small}>{write(mark)}</text>}
        </g>
      ))}
      {([[left, a, label(a + lean), 'left'], [right, b, label(b - lean), 'right']] as const).map(([value, at, over, side]) => (
        <g key={side} className="cmp-flag" data-side={side}>
          <path d={`M${at} ${y + height * 0.04}L${over} ${height * 0.3}`} />
          <circle cx={at} cy={y + height * 0.05} r={height * 0.075} />
          <rect x={over - wide} y="1" width={2 * wide} height={height * 0.42} rx={height * 0.2} />
          <text x={over} y={height * 0.335} fontSize={big}>{digits(value)}</text>
        </g>
      ))}
    </svg>
  );
}
