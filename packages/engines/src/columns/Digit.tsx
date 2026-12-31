import { useId } from 'react';
import { useLocale } from '@zero1/i18n';

/** Digits as they are written by hand, one line for each stroke, in a box of 64 × 96. */
const WESTERN = [
  'M33 9C17 9 10 28 10 49S17 88 32 88 54 69 54 48 48 9 33 9Z',
  'M17 28 38 9V88',
  'M12 28C13 15 22 8 33 8 45 8 53 16 53 28 53 46 30 63 11 87H55',
  'M13 17C18 11 25 8 32 8 44 8 51 16 51 26 51 38 41 45 28 46 43 46 54 54 54 67 54 80 44 88 31 88 22 88 15 85 10 78',
  'M39 9 9 63H57M42 40V88',
  'M50 9H19L15 43C21 38 28 35 34 35 47 35 55 46 55 61 55 78 45 88 31 88 22 88 15 85 10 79',
  'M49 12C45 9 41 8 36 8 19 8 10 28 10 54 10 76 18 88 32 88 45 88 54 78 54 64 54 50 45 41 33 41 21 41 12 50 10 62',
  'M10 9H54C41 32 31 58 27 88',
  'M32 45C20 42 14 34 14 25 14 15 22 8 32 8S50 15 50 25C50 34 44 42 32 45 17 49 10 57 10 67 10 80 19 88 32 88S54 80 54 67C54 57 47 49 32 45Z',
  'M53 34C51 46 43 54 31 54 19 54 10 45 10 32 10 18 19 8 32 8 46 8 54 20 54 42 54 68 46 88 30 88 24 88 19 86 15 82',
];
const EASTERN = [
  'M32 44 39 52 32 60 25 52Z',
  'M27 10C33 30 35 58 35 88',
  'M16 9C19 30 22 58 22 88M17 14C22 31 47 31 50 9',
  'M12 9C15 30 18 58 18 88M13 14C16 28 31 28 33 11 35 28 51 28 53 9',
  'M48 12C32 10 18 18 20 28 21 37 32 41 43 41 26 42 12 52 14 66 16 81 34 86 51 80',
  'M32 24C22 35 11 52 11 66 11 79 20 86 32 86S53 79 53 66C53 52 42 35 32 24Z',
  'M12 15C22 19 36 18 47 11 45 38 47 64 53 88',
  'M10 11 32 85 54 11',
  'M10 85 32 11 54 85',
  'M46 30C46 17 39 9 29 9S12 17 12 27 19 43 29 43 46 37 46 27C46 50 48 68 53 88',
];
const useStrokes = () => (useLocale().numerals === 'arabic' ? EASTERN : WESTERN);

/** A digit written with a pencil. `paint` is the colour of the pencil. */
export function Digit({ value, paint = 'ink' }: { value: number; paint?: string }) {
  const grain = useId();
  const path = useStrokes()[value];
  return (
    <svg className="cs-digit" viewBox="0 0 64 96" data-paint={paint} aria-hidden="true">
      {/* The paper shines through where its grain is deep. */}
      <pattern id={grain} width="17" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)">
        <path d="M1 1h.6M5 3h1.6M10 1.5h.4M14 4h1M2 6h1.2M8 6.5h.4M12 8h1.8M5 9.5h.5M1 11h.4M9 11.5h1.2M15 12h.4M4 13.5h1.4M12 14h.5" stroke="#fffdf6" strokeWidth="1.3" strokeLinecap="round" />
      </pattern>
      <path d={path} pathLength="1" />
      <path d={path} pathLength="1" className="cs-grain" style={{ stroke: `url(#${grain})` }} />
    </svg>
  );
}

/** For paper: the lines alone, in a drawing whose unit is a digit of 64 × 96. */
export const DigitLines = ({ value }: { value: number }) => <path d={useStrokes()[value]} />;

export const SIGNS = { plus: 'M10 50H54M32 28V72', minus: 'M10 50H54', times: 'M15 33 49 67M49 33 15 67' };
export function SignMark({ sign }: { sign: keyof typeof SIGNS }) {
  return (
    <svg className="cs-digit" viewBox="0 0 64 96" data-paint="ink" aria-hidden="true">
      <path d={SIGNS[sign]} />
    </svg>
  );
}

/** Writes a small 1 with a plus: one more ten below. */
export function PlusOne() {
  return (
    <svg className="cs-digit" viewBox="0 0 88 96" data-paint="extra" aria-hidden="true">
      <path d="M5 54H37M21 38V70" />
      <g transform="translate(30 0)"><path d={useStrokes()[1]} /></g>
    </svg>
  );
}
