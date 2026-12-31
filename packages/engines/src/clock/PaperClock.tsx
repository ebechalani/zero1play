import { useLocale } from '@zero1/i18n';
import type { ClockLevel } from './logic.ts';
import { hourAngle, minuteAngle } from './times.ts';

interface PaperClockProps {
  /** Without a time there are no hands: children draw them. */
  time: number | null;
  /** The hands are the solution. */
  isAnswer?: boolean;
  numbers: ClockLevel['numbers'];
  hasRing: boolean;
  /** Millimetres. */
  size: number;
}

/** A clock for a pencil: thin dark lines, and nothing that needs colours. */
export function PaperClock({ time, isAnswer, numbers, hasRing, size }: PaperClockProps) {
  const { n } = useLocale();
  return (
    <svg viewBox="-60 -60 120 120" className="ck-paper-clock" style={{ width: `${size}mm`, height: `${size}mm` }} aria-hidden>
      <circle r={hasRing ? 45 : 57} strokeWidth="2" />
      {Array.from({ length: 60 }, (_, mark) => (
        <path key={mark} transform={`rotate(${mark * 6})${hasRing ? '' : ' scale(1.27)'}`} d={mark % 5 === 0 ? 'M0-43V-38' : 'M0-43V-41'} strokeWidth={mark % 5 === 0 ? 1.4 : 0.6} />
      ))}
      {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => {
        const turn = (value * Math.PI) / 6;
        const inner = hasRing ? 31.5 : 40.5;
        return (
          <g key={value}>
            {(numbers === 'all' || (numbers === 'quarters' && value % 3 === 0)) && <text x={Math.sin(turn) * inner} y={-Math.cos(turn) * inner + 3.6} textAnchor="middle" fontSize={hasRing ? 9.6 : 11.5}>{n(value)}</text>}
            {hasRing && <text x={Math.sin(turn) * 52.5} y={-Math.cos(turn) * 52.5 + 2.5} textAnchor="middle" fontSize="7" className="ck-paper-ring">{n((value * 5) % 60)}</text>}
          </g>
        );
      })}
      {time !== null && (
        <g data-answer={isAnswer || undefined}>
          <path d={hasRing ? 'M0 6V-20' : 'M0 7V-26'} transform={`rotate(${hourAngle(time)})`} strokeWidth="4.6" />
          <path d={hasRing ? 'M0 7V-36' : 'M0 9V-46'} transform={`rotate(${minuteAngle(time)})`} strokeWidth="2.2" />
        </g>
      )}
      <circle r="2.6" className="ck-paper-pin" />
    </svg>
  );
}
