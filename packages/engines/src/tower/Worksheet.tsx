import { CutLine, WorksheetPage, type WorksheetProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { TowerConfig, TowerRound } from './logic.ts';
import './paper.css';
import { RING_TOYS } from './shapes.ts';
import { S } from './strings.ts';

/** Millimetres. */
const WIDEST = 56;
const FLOOR = 87;

/** A table of sticks to lay paper rings on, the rings to cut out, and a list for the moves. */
export function Worksheet({ rounds, answers }: WorksheetProps<TowerConfig, TowerRound>) {
  const { t, n } = useLocale();
  const most = rounds.reduce<readonly number[]>((goal, round) => (round.goal.length > goal.length ? round.goal : goal), []);
  const high = Math.min(15, 75 / most.length);
  const widthOf = (place: number) => WIDEST - place * Math.min(9, 32 / Math.max(1, most.length - 1));
  const top = FLOOR - high * (most.length + 0.5);
  return (
    <WorksheetPage instruction={t(S.paperRule)}>
      <svg className="tw-paper-table" viewBox="0 0 180 101" role="img" aria-label={t(S.poles)}>
        {[30, 90, 150].map((x, i) => (
          <g key={x}>
            <path d={`M${x - 3} ${FLOOR}V${top + 3}A3 3 0 0 1 ${x + 3} ${top + 3}V${FLOOR}Z`} />
            <text x={x} y={FLOOR + 9.2} textAnchor="middle">{n(i + 1)}</text>
          </g>
        ))}
        <path d={`M${150 + 27} ${FLOOR}V${top - 6}M${177} ${top - 6}L158 ${top - 0.5}L177 ${top + 5}Z`} />
        <rect x="1" y={FLOOR} width="178" height="13" rx="6.5" data-empty />
      </svg>
      <table className="tw-paper-list">
        <tbody>
          <tr>
            <th>{t(S.paperRingCount)}</th>
            {most.slice(1).map((_, i) => <td key={i}>{n(i + 2)}</td>)}
          </tr>
          <tr>
            <th>{t(S.paperMine)}</th>
            {most.slice(1).map((_, i) => <td key={i} />)}
          </tr>
          <tr>
            <th>{t(S.paperFewest)}</th>
            {most.slice(1).map((_, i) => <td key={i}>{answers && <b>{n(2 ** (i + 2) - 1)}</b>}</td>)}
          </tr>
        </tbody>
      </table>
      <CutLine />
      <p className="tw-paper-how">{t(S.paperRings)}</p>
      <div className="tw-paper-rings" dir="ltr">
        {most.map((ring, place) => <PaperRing key={ring} ring={ring} width={widthOf(place)} high={high} />)}
      </div>
    </WorksheetPage>
  );
}

/** Seen from the side, with marks to colour. */
function PaperRing({ ring, width, high }: { ring: number; width: number; high: number }) {
  const { pattern } = RING_TOYS[ring];
  const [middle, half] = [high / 2, width / 2];
  const count = Math.max(1, Math.floor((half - 5) / 6));
  const spots = Array.from({ length: count }, (_, i) => 6.5 + i * 6).flatMap((far) => [half - far, half + far]);
  const mark = (x: number) => {
    switch (pattern) {
      case 'dots': return <circle key={x} cx={x} cy={middle} r="1.7" data-full />;
      case 'rings': return <circle key={x} cx={x} cy={middle} r="1.9" />;
      case 'bars': return <path key={x} d={`M${x} ${middle - 2.6}V${middle + 2.6}`} />;
      case 'slants': return <path key={x} d={`M${x + 1.5} ${middle - 2.6}L${x - 1.5} ${middle + 2.6}`} />;
      case 'diamonds': return <path key={x} d={`M${x} ${middle - 2.6}L${x + 2} ${middle}L${x} ${middle + 2.6}L${x - 2} ${middle}Z`} />;
      case 'zigzag': return <path key={x} d={`M${x - 2.6} ${middle + 2}L${x - 0.9} ${middle - 2}L${x + 0.9} ${middle + 2}L${x + 2.6} ${middle - 2}`} />;
      case 'waves': return <path key={x} d={`M${x - 2.8} ${middle}Q${x - 1.4} ${middle - 3.4} ${x} ${middle}T${x + 2.8} ${middle}`} />;
    }
  };
  return (
    <svg viewBox={`-1 -1 ${width + 2} ${high + 2}`} style={{ width: `${width + 2}mm`, height: `${high + 2}mm` }} aria-hidden="true">
      <rect width={width} height={high} rx={high / 2} data-cut />
      {spots.map(mark)}
      <path d={`M${half - 2.6} ${middle - 0.8}v0.01M${half + 2.6} ${middle - 0.8}v0.01`} data-eyes />
      <path d={`M${half - 1.3} ${middle + 1}Q${half} ${middle + 2.3} ${half + 1.3} ${middle + 1}`} />
    </svg>
  );
}
