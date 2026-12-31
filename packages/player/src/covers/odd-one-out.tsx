import type { ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { drawFigure } from '@zero1/engines/odd-one-out/drawings.ts';
import type { Figure } from '@zero1/engines/odd-one-out/figures.ts';
import { HAND } from '@zero1/engines/odd-one-out/signs.ts';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

const toy = (shape: 'circle' | 'star', color: 'blue' | 'orange' | 'pink' | 'purple', dots: number): Figure => ({ kind: 'toy', shape, color, isSmall: false, isStriped: false, dots, inner: null });
const FIGURES = [toy('circle', 'blue', 2), toy('circle', 'orange', 1), toy('circle', 'pink', 3), toy('star', 'purple', 2)].map(drawFigure);

/** Middle and radius of the plates: three on the long capsule, and one that leaves. */
const PLACES = [[24, 27, 15.5], [56, 27, 15.5], [88, 27, 15.5], [86, 61, 14.5]] as const;

/** Three that belong together and one that does not. */
function chosen({ config, pictures }: Pick<CoverProps, 'config' | 'pictures'>): Resource[] {
  const others: string[] = config.others ?? [];
  const stranger = pictures.find(({ id }) => others.includes(id));
  if (stranger) return [...pictures.filter(({ id }) => !others.includes(id)).slice(0, 3), stranger];
  const facts: string[] = config.levels?.[1]?.facts ?? ['category'];
  const valueOf = (one: Resource) => facts.map((fact) => (fact === 'category' ? one.category : String(one.attributes?.[fact] ?? ''))).join();
  for (const one of pictures) {
    const [own, other] = [valueOf(one), pictures.find((another) => valueOf(another) !== valueOf(one))];
    const friends = pictures.filter((another) => valueOf(another) === own);
    if (own && other && friends.length >= 3) return [...friends.slice(0, 3), other];
  }
  return pictures.slice(0, 4);
}

function Cover({ config, pictures, show }: CoverProps) {
  const isDrawn = config.by === 'rule' || pictures.length < 4;
  const looks = isDrawn ? FIGURES.map((svg) => <Drawing key={svg} svg={svg} style={{ width: '100%', height: '100%' }} />) : chosen({ config, pictures }).map((one) => show(one));
  return (
    <>
      <Scene>
        <defs>
          <linearGradient id="odd-cover-mat" x2="0" y2="1">
            <stop stopColor="#A9E67F" />
            <stop offset=".5" stopColor="#5CC45A" />
            <stop offset="1" stopColor="#45B25A" />
          </linearGradient>
          <linearGradient id="odd-cover-rim" x2="1" y2="1">
            <stop stopColor="#A5F0E5" />
            <stop offset=".5" stopColor="#2BC4B3" />
            <stop offset="1" stopColor="#0E8F86" />
          </linearGradient>
        </defs>
        <rect x="5" y="11" width="102" height="36" rx="18" fill="#2E9E5B" />
        <rect x="5" y="8.500" width="102" height="36" rx="18" fill="url(#odd-cover-mat)" />
        {PLACES.map(([x, y, r]) => (
          <g key={x + y}>
            <circle cx={x} cy={y + 1.4} r={r} fill="#0B716B" />
            <circle cx={x} cy={y} r={r} fill="url(#odd-cover-rim)" />
            <circle cx={x} cy={y} r={r - 1.6} fill="#FFFFFF" />
          </g>
        ))}
      </Scene>
      <span style={{ position: 'absolute', left: 0, top: '50%', width: '100%', aspectRatio: '3 / 2', transform: 'translateY(-50%)' }}>
        {PLACES.map(([x, y, r], i) => <At key={x + y} x={x} y={y} size={r * 1.44}>{looks[i]}</At>)}
        <At x={102} y={66} size={13}>
          <Drawing svg={HAND} style={{ width: '100%', height: '100%', transform: 'rotate(14deg)' }} />
        </At>
      </span>
    </>
  );
}

/** Something in front of the drawing, measured like it: 120 wide and 80 high. */
const At = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => (
  <span style={{ position: 'absolute', display: 'grid', placeItems: 'center', left: `${(x - size / 2) / 1.2}%`, top: `${(y - size / 2) / 0.8}%`, width: `${size / 1.2}%`, height: `${size / 0.8}%` }}>{children}</span>
);

export const cover: EngineCover = { icon: 'odd-one-out', Cover };
