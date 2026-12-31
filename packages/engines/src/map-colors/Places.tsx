// One region of the island, or one lamp, with the colour that it has.
import { memo, useId, useState } from 'react';
import type { Place } from './board.ts';
import { distance, type Point } from './geometry.ts';
import { pathOf } from './Grounds.tsx';
import type { PaintName } from './paints.ts';
import { PAINTS } from './paints.ts';
import { Toy } from './Toys.tsx';

type Colour = PaintName | null;

/** The colour from before stays below until the new one has spread over it. */
function useBefore(paint: Colour): Colour {
  const [[now, before], setSeen] = useState<[Colour, Colour]>([paint, paint]);
  if (now === paint) return before;
  setSeen([paint, now]);
  return now;
}

const land = (paint: Colour) => `url(#mc-${paint ?? 'blank'})`;

export const Region = memo(function Region({ place, paint, from }: { place: Place; paint: Colour; from: Point }) {
  const id = `mc${useId().replace(/\W/g, '')}`;
  const before = useBefore(paint);
  const line = pathOf(place.outline, true);
  const reach = Math.max(...place.outline.map((point) => distance(point, from)));
  const edge = Math.max(5, Math.min(16, place.room * 0.17));
  return (
    <>
      <clipPath id={id}>
        <path d={line} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <path d={line} fill={land(before)} />
        {paint !== before && <circle key={`${paint} drop`} className="mc-splash" cx={from[0]} cy={from[1]} r={reach} fill={paint ? PAINTS[paint].base : '#fbf5ea'} style={{ transformOrigin: `${from[0]}px ${from[1]}px` }} />}
        <g key={paint} className={paint === before ? undefined : 'mc-dry'}>
          <path d={line} fill={land(paint)} />
          {paint && <path d={line} fill={`url(#mc-ground-${paint})`} opacity="0.3" />}
        </g>
        {/* Soft like a cushion: shade at the lower right, light at the upper left. */}
        <path d={line} fill="none" stroke={paint ? PAINTS[paint].shade : '#b98f5c'} strokeWidth={edge * 2} opacity={paint ? 0.36 : 0.24} transform={`translate(${-edge * 0.55} ${-edge * 0.75})`} />
        <path d={line} fill="none" stroke="#fff" strokeWidth={edge * 1.1} opacity={paint ? 0.5 : 0.9} transform={`translate(${edge * 0.4} ${edge * 0.5})`} />
      </g>
    </>
  );
});

export const Lamp = memo(function Lamp({ place: { at: [x, y], room }, paint }: { place: Place; paint: Colour }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {paint && <circle key={paint} className="mc-dry" r={room * 1.75} fill={`url(#mc-halo-${paint})`} pointerEvents="none" />}
      <g transform={`scale(${room / 50})`}>
        <rect x="-15" y="-57" width="30" height="20" rx="8" fill="#a9610b" />
        <rect x="-15" y="-59" width="30" height="20" rx="8" fill="url(#mc-brass)" />
        <circle cx="0" cy="1.5" r="48" fill={paint ? PAINTS[paint].shade : '#46549a'} />
        <circle r="46.5" fill="url(#mc-glass)" />
        {paint && <circle key={paint} className="mc-dry" r="46.5" fill={`url(#mc-glass-${paint})`} />}
        <path d="M-33-13Q-28-29-13-34" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.9" />
      </g>
    </g>
  );
});

/** What has grown in a colour. It hops in, and shakes its head while the neighbour has the same. */
export const Sign = memo(function Sign({ place: { sign }, paint, hops, isShy, delay }: { place: Place; paint: PaintName; hops: number; isShy: boolean; delay: number }) {
  return (
    <g transform={`translate(${sign.at.join(' ')}) scale(${sign.size / 100})`}>
      <g key={`${paint} ${hops}`} className="mc-grow">
        <g className="mc-cheer" style={{ animationDelay: `${delay}ms` }}>
          <g className={isShy ? 'mc-shy' : undefined}>
            <Toy paint={paint} />
          </g>
        </g>
      </g>
    </g>
  );
});
