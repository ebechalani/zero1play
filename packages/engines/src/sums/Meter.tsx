import type { CSSProperties } from 'react';

const Mini = ({ isPale = false }: { isPale?: boolean }) => (
  <svg viewBox="0 0 40 52" aria-hidden>
    <path d="M10 28C3 32 1 38 2 46l11-5M30 28c7 4 9 10 8 18l-11-5" fill={isPale ? '#cdd8f3' : '#e0455a'} />
    <path d="M20 2c9 7 12 16 12 25 0 8-2 13-4 18H12c-2-5-4-10-4-18C8 18 11 9 20 2Z" fill={isPale ? '#e3eafb' : '#ffffff'} />
    <path d="M20 2c5 4 8 8 10 13-6 3-14 3-20 0C12 10 15 6 20 2Z" fill={isPale ? '#cdd8f3' : '#ff6b6b'} />
    <circle cx="20" cy="26" r="7" fill={isPale ? '#b7c4e6' : '#fbbf24'} />
    <circle cx="20" cy="26" r="4" fill={isPale ? '#e3eafb' : '#27327c'} />
  </svg>
);

const GOALS = ['#ff9640', '#2cc7b6', '#ff8fbc', '#fbd45c'];

export interface MeterProps {
  all: number;
  done: number;
  /** Where the best flight was at this time. Null when nobody flies along. */
  pale: number | null;
  goal: number;
  label: string;
}

/** How high the rocket is: a ring for every sum, and the planet above them. */
export function Meter({ all, done, pale, goal, label }: MeterProps) {
  return (
    <div className="sm-meter" role="img" aria-label={label} style={{ '--all': all } as CSSProperties}>
      <i className="sm-meter-goal" style={{ background: GOALS[goal % GOALS.length] }} />
      <span className="sm-meter-way">
        {Array.from({ length: all }, (_, i) => (
          <i key={i} data-full={i >= all - done || undefined} />
        ))}
        {pale !== null && <span className="sm-meter-rocket" data-pale style={{ '--at': pale / all } as CSSProperties}><Mini isPale /></span>}
        <span className="sm-meter-rocket" style={{ '--at': done / all } as CSSProperties}><Mini /></span>
      </span>
    </div>
  );
}
