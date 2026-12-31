import type { ColorId } from './palette.ts';
import { INKS } from './inks.ts';
import { RING, teeth } from './wheels.ts';

/** The ring has this radius, and around it there is some room for its rim. */
export const RADIUS = 100;
export const VIEW = 114;
const TOOTH = 1.9;
/** Every wheel has a colour of its own, so it can be found again. */
const COLORS: ColorId[] = ['sky', 'pink', 'yellow', 'green', 'purple', 'orange', 'red', 'blue'];

export const Ring = () => (
  <svg className="pt-ring" viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} aria-hidden>
    <defs>
      <linearGradient id="pt-rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8FD0FF" />
        <stop offset=".45" stopColor="#3D7CF5" />
        <stop offset="1" stopColor="#2746B8" />
      </linearGradient>
    </defs>
    <path d={`M${-VIEW} 0A${VIEW} ${VIEW} 0 1 0 ${VIEW} 0A${VIEW} ${VIEW} 0 1 0 ${-VIEW} 0Z${teeth(RADIUS, RING, TOOTH)}`} fill="url(#pt-rim)" fillRule="evenodd" />
    <path d={teeth(RADIUS + 0.7, RING, TOOTH)} fill="none" stroke="#1D3A9E" strokeWidth="1.1" opacity=".55" />
    <circle r={VIEW - 5} fill="none" stroke="#fff" strokeWidth="1.8" opacity=".5" />
    <path d={`M${-VIEW * 0.86} ${-VIEW * 0.38}A${VIEW * 0.94} ${VIEW * 0.94} 0 0 1 ${-VIEW * 0.38} ${-VIEW * 0.86}`} fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
  </svg>
);

export interface WheelProps {
  teethCount: number;
  /** Place among the wheels of the game: gives it its colour. */
  order: number;
  holes: readonly number[];
  /** The hole with the pen in it. */
  hole: number;
  /** Lets the lines shine through. */
  isClear?: boolean;
}
/** A wheel of clear plastic around the point 0, 0. The holes lie on a spiral, so that none of them touch. */
export function Wheel({ teethCount, order, holes, hole, isClear }: WheelProps) {
  const radius = (RADIUS * teethCount) / RING;
  const { light, base, deep, shade } = INKS[COLORS[order % COLORS.length]];
  const id = `pt-wheel-${teethCount}-${isClear ? 'clear' : 'full'}`;
  const dot = Math.max(2.4, radius * 0.055);
  return (
    <>
      <defs>
        <radialGradient id={id} cx=".34" cy=".28" r=".85">
          <stop offset="0" stopColor={light} />
          <stop offset=".55" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </radialGradient>
      </defs>
      <path d={teeth(radius - 0.4, teethCount, TOOTH)} fill={`url(#${id})`} fillOpacity={isClear ? 0.62 : 1} stroke={deep} strokeWidth="1.3" strokeLinejoin="round" />
      <circle r={radius - 5} fill="none" stroke="#fff" strokeWidth="1.4" opacity=".6" />
      {holes.map((far) => (
        <circle key={far} className={far === hole ? 'pt-hole' : undefined} cx={far * radius} r={far === hole ? dot * 1.5 : dot} fill={far === hole ? '#fff' : shade} stroke={far === hole ? shade : light} strokeWidth="1.1" />
      ))}
      <circle r={dot * 1.3} fill={deep} stroke={light} strokeWidth="1.2" />
    </>
  );
}
