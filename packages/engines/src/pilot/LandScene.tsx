// The Moon, Mars and the Earth, as wide and as high as the window wants them.
import { createRng } from '@zero1/core';
import { LAND, type LandScene, type Place } from './land.ts';
import type { Point } from './flight.ts';
import { Layer, Paints, paint, Shine, VINYL, Watcher, type Vinyl } from './paint.tsx';

/** What a window shows: `left` and `top` are the corner of the scene in it. */
export interface View {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
}

const LOOK: Record<Place, { sky: [string, string]; far: string; ground: [string, string, string]; friends: [Vinyl, Vinyl] }> = {
  moon: { sky: ['#141C4A', '#4A4FA6'], far: '#6D74BE', ground: ['#EEF2FF', '#B9C3EA', '#7F8BC6'], friends: ['purple', 'turquoise'] },
  mars: { sky: ['#D9785A', '#FFD7AE'], far: '#E59A72', ground: ['#FFB489', '#E8764B', '#A8432F'], friends: ['leaf', 'turquoise'] },
  earth: { sky: ['#5FB4F7', '#DDF4FF'], far: '#9CD9B8', ground: ['#B7E77B', '#5CC45A', '#2E9E5B'], friends: ['pink', 'orange'] },
};

export const boxOf = ({ left, top, width, height }: View) => `${left} ${top} ${width} ${height}`;
export const pathOf = (line: readonly Point[]) => line.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

export function Sky({ scene, view }: { scene: LandScene; view: View }) {
  const { place, seed } = scene.round;
  const [high, low] = LOOK[place].sky;
  const rng = createRng(seed + 1);
  const spots = (count: number, bottom: number) => Array.from({ length: count }, () => ({ x: view.left + rng.next() * view.width, y: view.top + rng.next() * (bottom - view.top), size: rng.next() }));
  const right = view.left + view.width;
  // Never behind the waiting ship, and not in the corner where the sign of the pull hangs.
  const sun = view.left + view.width * (scene.start.x > LAND.width / 2 ? 0.32 : 0.64);
  return (
    <Layer box={boxOf(view)}>
      <Paints prefix="pi-sky" colors={['blue', 'leaf', 'yellow', 'snow', 'slate']} />
      <linearGradient id="pi-sky-air" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={high} />
        <stop offset="1" stopColor={low} />
      </linearGradient>
      <rect x={view.left - 5} y={view.top - 5} width={view.width + 10} height={view.height + 10} fill="url(#pi-sky-air)" />
      {place === 'moon' && (
        <>
          {spots(46, 62).map(({ x, y, size }, i) => (
            <circle key={i} cx={x} cy={y} r={0.25 + size * 0.5} fill={size > 0.8 ? '#FFE08A' : '#fff'} opacity={0.45 + size * 0.5} />
          ))}
          {/* From the Moon one sees the Earth. */}
          <g transform={`translate(${right - Math.min(20, view.width * 0.18)} ${view.top + 19})`}>
            <circle r="13.5" fill="#7DE8DA" opacity="0.1" />
            <circle r="10" fill={paint('pi-sky', 'blue')} />
            <path d="M-7.6 -3.4 Q-6 -8 -1.6 -8.2 Q1.4 -6.8 -0.8 -4.6 Q-3.2 -3.8 -3.6 -1.2 Q-6 1 -7.6 -3.4 Z M1.8 0.4 Q5.6 -2 7.6 0.6 Q6.6 5.6 3.2 7.2 Q0.8 4.4 1.8 0.4 Z M-5 5.4 Q-2.4 4 -1.4 6.4 Q-3 8.4 -5 5.4 Z" fill={paint('pi-sky', 'leaf')} />
            <path d="M-3 0.6 Q0.6 -1 3 -2.8 M-7 2.8 Q-4 3.6 -2 2.6 M2 -6.4 Q4.4 -6 5.6 -4.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.85" />
            <Shine x={-4.6} y={-5.8} rx={2.4} />
          </g>
        </>
      )}
      {place === 'mars' && (
        <>
          <circle cx={sun} cy={view.top + 16} r="9" fill="#FFF3D6" opacity="0.35" />
          <circle cx={sun} cy={view.top + 16} r="5" fill="#FFF9E8" />
          {/* Its two small moons are no round balls. */}
          <ellipse cx={right - 20} cy={view.top + 13} rx="3.6" ry="2.9" fill={paint('pi-sky', 'slate')} transform={`rotate(20 ${right - 20} ${view.top + 13})`} />
          <ellipse cx={right - 9} cy={view.top + 22} rx="2.1" ry="1.7" fill={paint('pi-sky', 'slate')} />
        </>
      )}
      {place === 'earth' && (
        <>
          <circle cx={sun} cy={view.top + 16} r="12" fill="#FFF3C4" opacity="0.5" />
          <circle cx={sun} cy={view.top + 16} r="7.5" fill={paint('pi-sky', 'yellow')} />
          <Shine x={sun - 3} y={view.top + 12} rx={2} />
          {[0.52, 0.72, 0.9].map((share, i) => (
            <g key={share} transform={`translate(${view.left + view.width * share} ${view.top + 12 + ((i * 13) % 20)}) scale(${1 - i * 0.12})`} fill={paint('pi-sky', 'snow')}>
              <circle cx="-7" cy="1.6" r="4.2" />
              <circle cx="7.4" cy="1.8" r="4" />
              <circle cx="0.4" cy="-1" r="6" />
              <rect x="-10" y="0.6" width="21" height="5.2" rx="2.6" />
            </g>
          ))}
        </>
      )}
    </Layer>
  );
}

/** Round hills in the haze. They stay a little behind when the ship flies sideways. */
export function FarHills({ scene, view }: { scene: LandScene; view: View }) {
  const { place, seed } = scene.round;
  const rng = createRng(seed + 2);
  const bottom = view.top + view.height;
  const count = Math.ceil((view.width + 40) / 19);
  return (
    <Layer box={boxOf(view)}>
      <g fill={LOOK[place].far} opacity="0.75">
        {Array.from({ length: count }, (_, i) => {
          const [rx, ry] = [13 + rng.next() * 9, 10 + rng.next() * (scene.round.hills ? 20 : 12)];
          return <ellipse key={i} cx={view.left - 20 + i * 19 + rng.next() * 6} cy={80} rx={rx} ry={ry} />;
        })}
        <rect x={view.left - 20} y="78" width={view.width + 40} height={bottom - 76} />
      </g>
    </Layer>
  );
}

export function Ground({ scene, view }: { scene: LandScene; view: View }) {
  const { ground, pad, round } = scene;
  const { place } = round;
  const { ground: [light, base, deep], friends } = LOOK[place];
  const bottom = view.top + view.height + 4;
  const top = pathOf(ground);
  const [first, last] = [ground[0], ground[ground.length - 1]];
  const rng = createRng(round.seed + 3);
  const room = pad.width / 2 + pad.travel;
  const at = (x: number) => ground.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best)).y;
  const deco = Array.from({ length: Math.ceil((view.width + 20) / 17) }, (_, i) => ({ x: view.left - 6 + i * 17 + rng.next() * 9, size: 0.7 + rng.next() * 0.6, kind: rng.int(0, 2), down: 7 + rng.next() * 6 }));
  return (
    <Layer box={boxOf(view)}>
      <Paints prefix="pi-ground" colors={[...new Set<Vinyl>([...friends, 'yellow', 'wood', 'leaf'])]} />
      <linearGradient id="pi-ground-body" x1="0" y1="50" x2="0" y2={Math.max(94, bottom)} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
      <path d={`${top} L${last.x} ${bottom} L${first.x} ${bottom} Z`} fill="url(#pi-ground-body)" />
      {/* The sun lies on the edge, and there is a softer band of shade below it. */}
      <path d={top} fill="none" stroke="#fff" strokeWidth="1.1" opacity="0.5" transform="translate(0 0.6)" strokeLinejoin="round" />
      <path d={top} fill="none" stroke={deep} strokeWidth="2.4" opacity="0.16" transform="translate(0 7)" strokeLinejoin="round" />
      {deco.map(({ x, size, kind, down }, i) => {
        const isAtPad = Math.abs(x - pad.x) < room + 6;
        const y = at(x);
        if (place === 'earth') {
          if (isAtPad) return null;
          return kind === 0 ? (
            <g key={i} transform={`translate(${x} ${y + 0.6}) scale(${size})`}>
              <rect x="-1.1" y="-9" width="2.2" height="9.6" rx="1.1" fill={paint('pi-ground', 'wood')} />
              <circle cx="0" cy="-12.4" r="5.6" fill={paint('pi-ground', 'leaf')} />
              <Shine x={-2.2} y={-15.4} rx={1.4} opacity={0.6} />
            </g>
          ) : (
            <g key={i} transform={`translate(${x} ${y + 0.6}) scale(${size})`}>
              <path d="M0 0 V-3.4" stroke="#1B7256" strokeWidth="0.7" strokeLinecap="round" />
              {[0, 72, 144, 216, 288].map((turn) => (
                <circle key={turn} cx="0" cy="-5.3" r="0.95" fill={kind === 1 ? '#fff' : '#FFC9DF'} transform={`rotate(${turn} 0 -4)`} />
              ))}
              <circle cx="0" cy="-4" r="0.85" fill="#FBBF24" />
            </g>
          );
        }
        return (
          <g key={i} transform={`translate(${x} ${y + down}) scale(${size})`}>
            <ellipse cx="0" cy="0" rx="4.6" ry="1.9" fill={deep} opacity="0.55" />
            <path d="M-4.6 0 A4.6 1.9 0 0 0 4.6 0 A4.7 2.6 0 0 1 -4.6 0 Z" fill="#fff" opacity="0.55" />
            {kind === 2 && !isAtPad && <ellipse cx="7.4" cy="-1.6" rx="1.5" ry="1.2" fill={base} stroke={deep} strokeWidth="0.3" strokeOpacity="0.4" />}
          </g>
        );
      })}
      {pad.travel > 0 && (
        <g>
          <rect x={pad.x - room - 3} y={pad.y + 3.6} width={2 * room + 6} height="1.8" rx="0.9" fill="#26346F" opacity="0.75" />
          <circle cx={pad.x - room - 3} cy={pad.y + 4.4} r="1.7" fill={paint('pi-ground', 'yellow')} />
          <circle cx={pad.x + room + 3} cy={pad.y + 4.4} r="1.7" fill={paint('pi-ground', 'yellow')} />
        </g>
      )}
      <Watcher prefix="pi-ground" color={friends[0]} x={pad.x - room - 6.5} y={at(pad.x - room - 6.5) + 1} size={0.82} />
      <Watcher prefix="pi-ground" color={friends[1]} x={pad.x + room + 6.5} y={at(pad.x + room + 6.5) + 1} size={0.66} delay={90} />
    </Layer>
  );
}

/** Above the middle of the landing place, in units of the scene. */
export const PAD_BOX = { over: 46, under: 7, beside: 4 };

export function Pad({ width, isMoving }: { width: number; isMoving: boolean }) {
  const { over, under, beside } = PAD_BOX;
  const half = width / 2;
  return (
    <svg viewBox={`${-half - beside} ${-over} ${width + 2 * beside} ${over + under}`} aria-hidden="true">
      <Paints prefix="pi-pad" colors={['yellow', 'coral', 'snow', 'slate', 'turquoise', 'ink']} />
      <linearGradient id="pi-pad-beam" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#FFF0A8" stopOpacity="0.62" />
        <stop offset="1" stopColor="#FFF0A8" stopOpacity="0" />
      </linearGradient>
      <path className="pi-beam" d={`M${-half + 1} 0 L${-half - 1.5} ${-over} H${half + 1.5} L${half - 1} 0 Z`} fill="url(#pi-pad-beam)" />
      {isMoving && [-half * 0.55, half * 0.55].map((x) => (
        <g key={x}>
          <circle cx={x} cy="3.7" r="2" fill={paint('pi-pad', 'ink')} />
          <circle cx={x} cy="3.7" r="0.8" fill="#fff" opacity="0.8" />
        </g>
      ))}
      <rect x={-half} y="0" width={width} height="3.6" rx="1.8" fill={paint('pi-pad', 'coral')} />
      <rect x={-half} y="0" width={width} height="1.9" rx="0.95" fill="#fff" />
      <rect x={-half * 0.45} y="0.25" width={half * 0.9} height="1.4" rx="0.7" fill={VINYL.yellow[1]} />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * (half + 0.4)} 0)`}>
          <rect x="-0.55" y="-4.4" width="1.1" height="6.4" rx="0.55" fill={paint('pi-pad', 'slate')} />
          <circle cy="-5.4" r="3" fill="#FFE08A" opacity="0.28" />
          <circle cy="-5.4" r="1.6" fill={paint('pi-pad', 'yellow')} />
          <Shine x={-0.5} y={-6} rx={0.5} />
        </g>
      ))}
    </svg>
  );
}

/** How strongly this place pulls: a weight on a spring, as on a kitchen scale. */
const STRETCH: Record<Place, number> = { moon: 5, mars: 9, earth: 17 };
export function PullSign({ place }: { place: Place }) {
  const { ground: [light, base, deep] } = LOOK[place];
  const long = STRETCH[place];
  const turns = 5;
  const spring = Array.from({ length: turns * 2 }, (_, i) => `L${i % 2 === 0 ? 3.4 : -3.4} ${-15 + ((i + 0.5) * long) / (turns * 2)}`).join(' ');
  return (
    <svg className="pi-pull" viewBox="-28 -28 56 56" aria-hidden="true">
      <Paints prefix="pi-pull" colors={['snow', 'ink', 'yellow', 'leaf']} />
      <radialGradient id="pi-pull-globe" cx="0.3" cy="0.24" r="0.85">
        <stop offset="0" stopColor={light} />
        <stop offset="0.5" stopColor={place === 'earth' ? '#3F8CF4' : base} />
        <stop offset="1" stopColor={place === 'earth' ? '#1B46B8' : deep} />
      </radialGradient>
      <circle cy="1" r="27" fill="#1E2F86" opacity="0.3" />
      <circle r="26.6" fill={paint('pi-pull', 'snow')} />
      <circle r="22.6" fill={paint('pi-pull', 'ink')} />
      <circle cx="-9.5" cy="2" r="9.4" fill="url(#pi-pull-globe)" />
      {place === 'earth' ? (
        <path d="M-16.6 -1 Q-14 -6 -9.6 -5 Q-9 -1.6 -12.4 0 Q-14 3.4 -16.6 -1 Z M-8 3 Q-4 0.6 -1.8 3 Q-3 7.6 -6.4 8.6 Q-9 6 -8 3 Z" fill={paint('pi-pull', 'leaf')} />
      ) : (
        <g fill={deep} opacity="0.5">
          <circle cx="-12.6" cy="4.6" r="2.1" />
          <circle cx="-6.6" cy="-0.6" r="1.6" />
          <circle cx="-6.8" cy="6.8" r="1.2" />
        </g>
      )}
      <Shine x={-13} y={-3.4} rx={2.4} />
      <g transform="translate(9.6 1.4) scale(1.16)">
        <path d="M-6 -15.6 H6" stroke="#E3EAFB" strokeWidth="2.2" strokeLinecap="round" />
        <path d={`M0 -15 ${spring} L0 ${-15 + long + 0.8}`} fill="none" stroke="#7DE8DA" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
        <circle cy={-15 + long + 4.6} r="4.2" fill={paint('pi-pull', 'yellow')} />
        <Shine x={-1.4} y={-15 + long + 3} rx={1.2} />
      </g>
    </svg>
  );
}
