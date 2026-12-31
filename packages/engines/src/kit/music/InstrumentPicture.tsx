// Small toys to choose an instrument by its picture.
import type { ReactNode } from 'react';
import type { Instrument } from '@zero1/audio';
import { cx } from '@zero1/ui';

const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />;

const PICTURES = {
  keys: (
    <>
      <path d="M22 74v14M74 74v14" stroke="#47249E" strokeWidth="8" strokeLinecap="round" />
      <rect x="8" y="12" width="80" height="64" rx="12" fill="#6938D9" />
      <rect x="8" y="10" width="80" height="60" rx="12" fill="#8B5CF6" />
      <rect x="22" y="18" width="52" height="16" rx="6" fill="#CDB8FF" />
      <path d="M10 46h76v14a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10Z" fill="#fff" />
      <path d="M10 62h76a10 10 0 0 1-10 8H20a10 10 0 0 1-10-8Z" fill="#D5DEF7" />
      <path d="M25 46v24M40.5 46v24M56 46v24M71 46v24" stroke="#A9B7E2" strokeWidth="2.5" />
      <path d="M25 44v12M40.5 44v12M71 44v12" stroke="#1E2A5A" strokeWidth="8" strokeLinecap="round" />
      <rect x="6" y="38" width="84" height="8" rx="4" fill="#47249E" />
      <Shine d="M17 22c0-3 1.5-5 5-6" />
    </>
  ),
  xylophone: (
    <>
      <path d="M8 34 88 42M8 68 88 58" stroke="#8E5A34" strokeWidth="9" strokeLinecap="round" />
      <path d="M8 32 88 40M8 66 88 56" stroke="#F2C078" strokeWidth="7" strokeLinecap="round" />
      {[
        ['#FF6B6B', '#E0455A', 12, 76],
        ['#FBBF24', '#F08C1A', 30, 66],
        ['#5CC45A', '#2E9E5B', 48, 56],
        ['#2563EB', '#1B46B8', 66, 46],
        ['#8B5CF6', '#6938D9', 84, 36],
      ].map(([base, deep, x, length]) => (
        <g key={x} strokeWidth="14" strokeLinecap="round">
          <path d={`M${x} ${52 - Number(length) / 2 + 9}v${Number(length) - 14}`} stroke={deep as string} />
          <path d={`M${x} ${52 - Number(length) / 2 + 6}v${Number(length) - 15}`} stroke={base as string} />
        </g>
      ))}
      <Shine d="M8.5 22v9M26.5 27v7" />
    </>
  ),
  flute: (
    <g transform="rotate(-38 48 48)">
      <rect x="0" y="41" width="96" height="18" rx="9" fill="#0B6470" />
      <rect x="0" y="38" width="96" height="18" rx="9" fill="#14B8A6" />
      <rect x="0" y="38" width="26" height="18" rx="9" fill="#FBBF24" />
      <rect x="20" y="38" width="8" height="18" fill="#F08C1A" />
      <ellipse cx="13" cy="45" rx="6" ry="3.5" fill="#A34A08" />
      {[40, 52, 64, 76].map((x) => (
        <circle key={x} cx={x} cy="46.5" r="4" fill="#0B6470" />
      ))}
      <Shine d="M34 41.5h50" />
    </g>
  ),
  trumpet: (
    <g transform="rotate(-14 48 48)">
      <path d="M26 46h44a12 12 0 0 1 0 24H40a12 12 0 0 1 0-24" fill="none" stroke="#E07A16" strokeWidth="8" />
      <path d="M26 44h44a12 12 0 0 1 0 24H40a12 12 0 0 1 0-24" fill="none" stroke="#FBBF24" strokeWidth="7" />
      <path d="M44 26v34M55 26v34M66 26v34" stroke="#F08C1A" strokeWidth="8" strokeLinecap="round" />
      <path d="M43 25v32M54 25v32M65 25v32" stroke="#FFE08A" strokeWidth="6" strokeLinecap="round" />
      <path d="M43 22h.1M54 22h.1M65 22h.1" stroke="#FF6B6B" strokeWidth="11" strokeLinecap="round" />
      <path d="M36 44C20 42 12 34 6 22c-5 14-5 32 0 46 6-12 14-20 30-20Z" fill="#FBBF24" />
      <path d="M36 47C20 48 12 56 6 68c-2-5-3.5-11-3.7-17C14 52 24 47 36 45Z" fill="#F08C1A" />
      <ellipse cx="6" cy="45" rx="5" ry="23" fill="#A34A08" />
      <path d="M82 44h8" stroke="#F08C1A" strokeWidth="11" strokeLinecap="round" />
      <Shine d="M16 36c4 3 9 5 15 6" />
    </g>
  ),
  harp: (
    <>
      <path d="M30 26v52M41 32v46M52 36v42M63 34v44M74 26v40" stroke="#93B8FF" strokeWidth="3" strokeLinecap="round" />
      <path d="M18 82C18 60 18 38 18 16" stroke="#C9620F" strokeWidth="12" strokeLinecap="round" fill="none" />
      <path d="M17 81C17 60 17 38 17 15" stroke="#FBBF24" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M18 16c16 0 20 14 36 14 12 0 14-12 24-14 8 0 8 10 2 12" stroke="#C9620F" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M17 14c16 0 20 14 36 14 12 0 14-12 24-14 8 0 8 9 2 11" stroke="#FBBF24" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M80 30C80 60 56 82 20 83" stroke="#C9620F" strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M79 29C79 58 55 80 19 81" stroke="#FF9640" strokeWidth="10" strokeLinecap="round" fill="none" />
      <Shine d="M14.5 24v18" />
    </>
  ),
  handdrum: (
    <>
      <path d="M10 34v34c0 11 17 20 38 20s38-9 38-20V34Z" fill="#E0455A" />
      <path d="M10 34v30c0 11 14 19 30 20V34Z" fill="#FF6B6B" />
      <path d="m13 46 13 33 14-29 14 32 14-31 12 26 6-25" fill="none" stroke="#FFF4DC" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M8 30v8c0 11 18 20 40 20s40-9 40-20v-8Z" fill="#F08C1A" />
      <ellipse cx="48" cy="30" rx="40" ry="19" fill="#FBBF24" />
      <ellipse cx="48" cy="30" rx="33" ry="14.5" fill="#FFF4DC" />
      <path d="M58 26 84 6M40 28 22 6" stroke="#C98A4B" strokeWidth="5" strokeLinecap="round" />
      <path d="M57 26h.1M41 28h.1" stroke="#2563EB" strokeWidth="12" strokeLinecap="round" />
    </>
  ),
} satisfies Partial<Record<Instrument, ReactNode>>;

/** The instruments that have a picture. All of them sound good on two octaves above middle C. */
export type PicturedInstrument = keyof typeof PICTURES;
export const PICTURED_INSTRUMENTS = Object.keys(PICTURES) as PicturedInstrument[];

export const InstrumentPicture = ({ name, className }: { name: PicturedInstrument; className?: string }) => (
  <svg viewBox="0 0 96 96" className={cx('mk-picture', className)} aria-hidden="true">
    {PICTURES[name]}
  </svg>
);
