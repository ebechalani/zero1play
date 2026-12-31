// The board of the show: a blue vinyl frame with little lamps, and a sheet on which the question stands.
import { useId, type CSSProperties, type ReactNode } from 'react';
import type { IconName } from '@zero1/art';
import { cx, RoundButton } from '@zero1/ui';
import { buttonOf, frameOf, type Box } from './room.ts';

/** Lamps are so many times their own size apart. */
const APART = 5.2;

/** Along the middle of the frame, beginning at the upper left. */
function lampsOn({ width, height }: Box, frame: number): { x: number; y: number }[] {
  const [across, down] = [width - frame, height - frame].map((side) => Math.max(2, Math.round((side - frame) / (frame * 0.5 * APART))));
  const at = (i: number, count: number, side: number) => frame * 1.15 + ((side - 2.3 * frame) * i) / (count - 1);
  const top = Array.from({ length: across }, (_, i) => ({ x: at(i, across, width), y: frame / 2 }));
  const side = Array.from({ length: down }, (_, i) => ({ x: width - frame / 2, y: at(i, down, height) }));
  return [...top, ...side, ...top.map(({ x }) => ({ x: width - x, y: height - frame / 2 })), ...side.map(({ y }) => ({ x: frame / 2, y: height - y }))];
}

interface BoardProps {
  size: Box;
  /** All lamps light up one after the other. */
  isGlad?: boolean;
  /** Words appear on dark glass. */
  isDark?: boolean;
  className?: string;
  children: ReactNode;
}

export function Board({ size, isGlad = false, isDark = false, className, children }: BoardProps) {
  const id = useId();
  const { width, height } = size;
  const frame = frameOf(size);
  const round = Math.min(44, Math.min(width, height) * 0.2);
  const lamp = frame * 0.25;
  return (
    <div className={cx('quiz-board', className)} data-glad={isGlad || undefined} data-glass={isDark || undefined} style={{ width, height, padding: frame, '--frame': `${frame}px` } as CSSProperties}>
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden>
        <defs>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#6E9BFF" />
            <stop offset="0.4" stopColor="#2F6BF0" />
            <stop offset="1" stopColor="#1B46B8" />
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor={isDark ? '#33438C' : '#FFFFFF'} />
            <stop offset="1" stopColor={isDark ? '#1E2A5A' : '#EDF3FF'} />
          </linearGradient>
          <radialGradient id={`${id}l`} cx="0.36" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#FFFBEA" />
            <stop offset="0.45" stopColor="#FFDC75" />
            <stop offset="1" stopColor="#F39A1F" />
          </radialGradient>
        </defs>
        <rect y={frame * 0.42} width={width} height={height - frame * 0.1} rx={round} fill="#1E2F86" />
        <rect width={width} height={height - frame * 0.1} rx={round} fill={`url(#${id}f)`} />
        <path d={`M${round} ${frame * 0.16}H${width - round}`} stroke="#C5D8FF" strokeWidth={frame * 0.12} strokeLinecap="round" opacity="0.75" />
        <rect x={frame} y={frame} width={width - 2 * frame} height={height - 2 * frame} rx={Math.max(8, round - frame * 0.7)} fill="#173A9C" />
        <rect x={frame} y={frame * 1.14} width={width - 2 * frame} height={height - 2.14 * frame} rx={Math.max(8, round - frame * 0.7)} fill={`url(#${id}s)`} />
        {lampsOn(size, frame).map(({ x, y }, i) => (
          <g key={i} className="quiz-lamp" style={{ '--i': i } as CSSProperties}>
            <circle cx={x} cy={y + lamp * 0.3} r={lamp * 1.15} fill="#1B3A99" />
            <circle cx={x} cy={y} r={lamp} fill={`url(#${id}l)`} />
          </g>
        ))}
      </svg>
      <div className="quiz-sheet">{children}</div>
    </div>
  );
}

interface BoardButtonProps {
  board: Box;
  icon: IconName;
  label: string;
  color: 'yellow' | 'leaf';
  /** Something is being read right now. */
  isBusy?: boolean;
  onPress(): void;
}

/** The round button on the board: hear it again, or go on. */
export const BoardButton = ({ board, icon, label, color, isBusy, onPress }: BoardButtonProps) => (
  <RoundButton icon={icon} label={label} color={color} sound={null} className="quiz-button" data-busy={isBusy || undefined} style={{ '--cap': `${buttonOf(board) - 6}px` } as CSSProperties} onClick={onPress} />
);
