// What lies in a square: a picture of the library, one of our own six signs, or a number.
import { Picture, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SudokuRound } from './logic.ts';
import { SHAPES } from './strings.ts';

const STAR = 'M50 9L61.6 34.8L89.8 37.6L68.6 56.4L74.8 84.2L50 69.6L25.2 84.2L31.4 56.4L10.2 37.6L38.4 34.8Z';
/** One outline for each sign. A `line` is drawn with a thick pen, the others are filled and rounded by theirs. */
const DRAWN: { name: keyof typeof SHAPES; path: string; pen: number; isLine?: boolean; shine: string }[] = [
  { name: 'ring', path: 'M50 22A28 28 0 1 1 49.9 22Z', pen: 22, isLine: true, shine: 'M27 37Q31 28 40 24' },
  { name: 'bar', path: 'M50 24V76', pen: 32, isLine: true, shine: 'M43 24V40' },
  { name: 'heart', path: 'M50 83C22 64 15 50 15 37A18 18 0 0 1 50 30A18 18 0 0 1 85 37C85 50 78 64 50 83Z', pen: 8, shine: 'M23 38Q24 29 32 27' },
  { name: 'triangle', path: 'M50 18L85 79H15Z', pen: 16, shine: 'M38 43L45 31' },
  { name: 'star', path: STAR, pen: 9, shine: 'M42 37L47 26' },
  { name: 'moon', path: 'M60 14A37 37 0 1 0 84 66A31 31 0 0 1 60 14Z', pen: 9, shine: 'M22 44Q25 31 36 25' },
];
const PAINTS = [['#93b8ff', '#2f6cf0', '#1b46b8'], ['#ffe793', '#fbb91f', '#e07a10'], ['#ffb3a9', '#ff6464', '#cf3a55'], ['#bdeb82', '#55bf56', '#278c50'], ['#d5c3ff', '#8b5cf6', '#5f30cc'], ['#8ff0e3', '#17b9a8', '#0a7f7a']];

/** The gradients of all signs, once on the page. */
export const SignPaints = () => (
  <svg width="0" height="0" className="sd-paints" aria-hidden="true">
    <defs>
      {PAINTS.map(([light, base, deep], i) => (
        <linearGradient key={base} id={`sd-paint-${i}`} gradientUnits="userSpaceOnUse" x1="18" y1="12" x2="80" y2="90">
          <stop offset="0" stopColor={light} />
          <stop offset="0.42" stopColor={base} />
          <stop offset="0.72" stopColor={base} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      ))}
    </defs>
  </svg>
);

/** `isPaper`: lines for a printer, instead of paint. */
export function Shape({ sign, isPaper = false }: { sign: number; isPaper?: boolean }) {
  const { path, pen, isLine, shine } = DRAWN[sign - 1];
  const draw = (paint: string, width: number, fill = isLine ? 'none' : paint) => (
    <path d={path} fill={fill} stroke={paint} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round" />
  );
  if (isPaper) return <svg viewBox="0 0 100 100" aria-hidden="true">{draw('#1e2a5a', pen + 5)}{draw('#fff', pen - 3)}</svg>;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g transform="translate(0 4)">{draw(PAINTS[sign - 1][2], pen)}</g>
      {draw(`url(#sd-paint-${sign - 1})`, pen)}
      <path d={shine} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

type Looks = Pick<SudokuRound, 'signs' | 'items'>;

export function Sign({ sign, looks: { signs, items }, resource }: { sign: number; looks: Looks; resource: StageEnv['resource'] }) {
  const { n } = useLocale();
  if (signs === 'pictures') return <Picture resource={resource(items[sign - 1])} still alt="" className="sd-picture" />;
  if (signs === 'shapes') return <Shape sign={sign} />;
  return <b className="sd-number">{n(sign)}</b>;
}

/** What a sign is called. */
export function useNames({ signs, items }: Looks, resource: StageEnv['resource']): (sign: number) => string {
  const { t, n } = useLocale();
  return (sign) => (signs === 'pictures' ? t(resource(items[sign - 1])?.name) : signs === 'shapes' ? t(SHAPES[DRAWN[sign - 1].name]) : n(sign));
}

/** Two equal signs look at each other through these little screens. The direction goes from -1 to 1. */
export const Eyes = ({ toward: [x, y] }: { toward: [number, number] }) => (
  <svg className="sd-eyes" viewBox="0 0 100 56" aria-hidden="true">
    <rect x="3" y="6" width="94" height="48" rx="24" fill="#141c42" opacity="0.35" />
    <rect x="3" y="2" width="94" height="48" rx="24" fill="#1e2a5a" />
    <path d="M18 15Q24 8 36 8" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.28" />
    {[34, 66].map((eye) => <ellipse key={eye} cx={eye + x * 13} cy={26 + y * 9} rx="7.5" ry="10" fill="#8ff5ff" />)}
  </svg>
);
