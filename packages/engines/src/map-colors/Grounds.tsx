// What lies under and around the places: the sea with its island, or an evening with ropes.
import { memo } from 'react';
import { createRng } from '@zero1/core';
import type { View } from './board.ts';
import { distance, isInside, toLine, type Point } from './geometry.ts';
import type { Room } from './layout.ts';

export const pathOf = (line: readonly Point[], isClosed = false) => `M${line.map((point) => point.join(' ')).join('L')}${isClosed ? 'Z' : ''}`;

type Panel = Room['panel'];
const corner = ({ width, height }: Panel) => Math.min(44, Math.min(width, height) * 0.11);

/** Free places for a boat and other small things, the largest first. */
function freeSpots(panel: Panel, isFree: (point: Point) => number, least: number, count: number): { at: Point; room: number }[] {
  const spots: { at: Point; room: number }[] = [];
  const step = 14;
  for (let i = 0; i < count; i++) {
    let best = { at: [0, 0] as Point, room: 0 };
    for (let x = panel.x + step; x < panel.x + panel.width; x += step) {
      for (let y = panel.y + step; y < panel.y + panel.height; y += step) {
        const edge = Math.min(x - panel.x, y - panel.y, panel.x + panel.width - x, panel.y + panel.height - y) - 8;
        const room = Math.min(edge, isFree([x, y]), ...spots.map((spot) => distance(spot.at, [x, y]) - spot.room * 1.6));
        if (room > best.room) best = { at: [x, y], room };
      }
    }
    if (best.room < least) break;
    spots.push(best);
  }
  return spots;
}

const Fish = () => (
  <>
    <path d="M22 0L42-15Q46 0 42 15Z" fill="#e66a1f" stroke="#e66a1f" strokeWidth="4" strokeLinejoin="round" />
    <ellipse rx="31" ry="21" fill="url(#mc-heart)" />
    <path d="M-8-18Q4 0-8 18" fill="none" stroke="#fff" strokeWidth="6" opacity="0.85" />
    <circle cx="-18" cy="-4" r="4.4" fill="#1e2a5a" />
    <circle cx="-19.4" cy="-5.6" r="1.5" fill="#fff" />
  </>
);
const Ring = () => (
  <>
    <circle r="28" fill="none" stroke="#a92b55" strokeWidth="17" transform="translate(1 4)" opacity="0.6" />
    <circle r="28" fill="none" stroke="#fff" strokeWidth="17" />
    <circle r="28" fill="none" stroke="#ff6b6b" strokeWidth="17" strokeDasharray="22 22" />
    <path d="M-22-18Q-14-28-3-29" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
  </>
);
const Turtle = () => (
  <>
    {[[-24, -19], [24, -19], [-24, 19], [24, 19]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="12" ry="8" fill="#4bb35c" transform={`rotate(${x! * y! > 0 ? 40 : -40} ${x} ${y})`} />)}
    <circle cx="-37" r="11" fill="#7fd46a" />
    <circle cx="-40" cy="-4" r="2.6" fill="#1e2a5a" />
    <circle cx="-40" cy="4" r="2.6" fill="#1e2a5a" />
    <ellipse cx="1" cy="2" rx="30" ry="25" fill="#1b7256" />
    <ellipse rx="29" ry="24" fill="url(#mc-crown)" />
    <path d="M-10-12L8-12L17 2L6 14L-10 13L-18 0Z" fill="#fff" opacity="0.28" />
  </>
);
const SEA_THINGS = [Turtle, Ring, Fish];

export const Sea = memo(function Sea({ panel, view, seed }: { panel: Panel; view: View; seed: number }) {
  const { shores, scale } = view;
  const [coast, ...lakes] = shores;
  const land = pathOf(coast!, true);
  const beach = Math.max(5, 24 * scale);
  const free = (point: Point) => (isInside(point, coast!) ? 0 : toLine(point, coast!, true) - beach);
  const things = freeSpots(panel, free, 17, 3);
  const rng = createRng(seed);
  const glints = Array.from({ length: 26 }, (): Point => [panel.x + rng.next() * panel.width, panel.y + rng.next() * panel.height]).filter((at) => free(at) > 12 && things.every((thing) => distance(thing.at, at) > thing.room + 14));
  const r = corner(panel);
  return (
    <g>
      <rect {...panel} y={panel.y + 3} rx={r} fill="#6f86c4" />
      <rect {...panel} height={panel.height - 3} rx={r} fill="url(#mc-rim)" />
      <rect x={panel.x + 6} y={panel.y + 6} width={panel.width - 12} height={panel.height - 15} rx={r - 5} fill="url(#mc-sea)" />
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6">
        {glints.map(([x, y]) => <path key={x} d={`M${x - 9} ${y}q4.5 -5 9 0t9 0`} />)}
      </g>
      <g strokeLinejoin="round">
        <path d={land} fill="#0f6bb0" stroke="#0f6bb0" strokeWidth={beach * 2} opacity="0.3" transform={`translate(${beach * 0.5} ${beach * 0.95})`} />
        <path d={land} fill="none" stroke="#dffbf6" strokeWidth={beach * 3.1} opacity="0.45" />
        <path d={land} fill="#c98a4b" stroke="#c98a4b" strokeWidth={beach * 2} transform={`translate(0 ${beach * 0.42})`} />
        <path d={land} fill="#ffe9c2" stroke="#ffe9c2" strokeWidth={beach * 2} />
        <path d={land} fill="none" stroke="#e5bd84" strokeWidth={beach * 0.5} opacity="0.7" />
      </g>
      {lakes.map((lake, i) => <path key={i} d={pathOf(lake, true)} fill="#c98a4b" />)}
      {things.map(({ at: [x, y], room }, i) => {
        const Thing = SEA_THINGS[(i + seed) % SEA_THINGS.length]!;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="mc-float" style={{ animationDelay: `${i * -1.3}s` }}>
              <g transform={`scale(${Math.min(room / 52, 0.9)}) rotate(${i % 2 ? 10 : -10})`}>
                <Thing />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
});

/** The outline of a river: wide where it meets the sea, narrow at the spring. */
function banks(line: readonly Point[], mouth: number, spring: number): string {
  const side = (sign: 1 | -1) => line.map(([x, y], i): Point => {
    const [[ax, ay], [bx, by]] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const half = ((mouth + ((spring - mouth) * i) / (line.length - 1)) / 2) * sign;
    return [x - ((by - ay) / long) * half, y + ((bx - ax) / long) * half];
  });
  return pathOf([...side(1), ...side(-1).reverse()], true);
}

/** The water on the land lies above the borders. */
export const Water = memo(function Water({ view }: { view: View }) {
  const [, ...lakes] = view.shores;
  const wide = Math.max(5.5, 13 * view.scale);
  return (
    <g strokeLinejoin="round" strokeLinecap="round" fill="none" pointerEvents="none">
      {lakes.map((lake, i) => (
        <g key={i}>
          <path d={pathOf(lake, true)} fill="#ffe9c2" stroke="#ffe9c2" strokeWidth={wide * 1.6} />
          <path d={pathOf(lake, true)} fill="url(#mc-sea)" stroke="#2f9fd6" strokeWidth={wide * 0.4} />
          <path d={pathOf(lake.slice(Math.floor(lake.length * 0.5), Math.floor(lake.length * 0.72)))} stroke="#fff" strokeWidth={wide * 0.45} opacity="0.6" />
        </g>
      ))}
      {view.rivers.map((river, i) => {
        const [x, y] = river.at(-1)!;
        const wet = wide * 1.5;
        return (
          <g key={i}>
            <path d={banks(river, wet * 1.5 + 7, wet + 6)} fill="#fff4dc" />
            <circle cx={x} cy={y} r={wet * 1.15 + 3} fill="#fff4dc" />
            <path d={banks(river, wet * 1.5, wet * 0.8)} fill="#46b9e6" />
            <circle cx={x} cy={y} r={wet * 1.15} fill="#46b9e6" />
            <path d={`M${x - wet * 0.62} ${y}q${wet * 0.05} ${-wet * 0.62} ${wet * 0.72} ${-wet * 0.62}`} stroke="#fff" strokeWidth={wet * 0.28} opacity="0.9" />
            <path d={pathOf(river.slice(7, 13))} stroke="#fff" strokeWidth={wet * 0.22} opacity="0.7" />
          </g>
        );
      })}
    </g>
  );
});

export const Evening = memo(function Evening({ panel, view, seed }: { panel: Panel; view: View; seed: number }) {
  const { x, y, width, height } = panel;
  const r = corner(panel);
  const rng = createRng(seed);
  const free = (point: Point) => Math.min(...view.places.map(({ at, room }) => distance(at, point) - room), ...view.links.map(({ line }) => toLine(point, line)));
  const stars = Array.from({ length: Math.round(Math.min(70, (width * height) / 9000)) }, (): Point => [x + 16 + rng.next() * (width - 32), y + 16 + rng.next() * (height * 0.8)]).filter((at) => free(at) > 7);
  const moon = freeSpots({ ...panel, height: height * 0.6 }, free, 22, 1)[0];
  const id = `mc-evening-${seed}`;
  const hill = (at: number, peak: number) => `M${x - 20} ${y + height}V${y + height * at}Q${x + width * 0.25} ${y + height * peak} ${x + width * 0.55} ${y + height * at}T${x + width + 20} ${y + height * (at - 0.02)}V${y + height}Z`;
  return (
    <g>
      <clipPath id={id}>
        <rect x={x + 6} y={y + 6} width={width - 12} height={height - 15} rx={r - 5} />
      </clipPath>
      <rect {...panel} y={y + 3} rx={r} fill="#6f86c4" />
      <rect {...panel} height={height - 3} rx={r} fill="url(#mc-rim)" />
      <g clipPath={`url(#${id})`}>
        <rect {...panel} fill="url(#mc-night)" />
        <path d={hill(0.86, 0.68)} fill="#34549b" opacity="0.55" />
        <path d={hill(0.95, 0.85)} fill="url(#mc-hill)" opacity="0.8" />
        {stars.map(([sx, sy], i) => <circle key={i} cx={sx} cy={sy} r={i % 4 ? 1.7 : 3} fill={i % 3 ? '#fff' : '#ffe08a'} opacity={i % 4 ? 0.6 : 0.9} />)}
        {moon && (
          <g transform={`translate(${moon.at.join(' ')}) rotate(-24) scale(${Math.min(moon.room, 46) / 50})`} opacity="0.85">
            <path d="M8-34A34 34 0 1 0 30 18A28 28 0 0 1 8-34Z" fill="#c98a2b" transform="translate(2 3)" />
            <path d="M8-34A34 34 0 1 0 30 18A28 28 0 0 1 8-34Z" fill="#ffe9b0" />
            <path d="M-24-2Q-22-16-12-23" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
      </g>
    </g>
  );
});
