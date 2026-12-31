// The map itself: a tray of sea in which the lands lie like flat vinyl pieces. Never mirrored.
import { useId, useMemo, type CSSProperties, type ReactNode } from 'react';
import { cx } from '@zero1/ui';
import { RIM, type Frame } from './layout.ts';
import { outlineOf } from './maps.ts';
import type { MapShapes } from './outline.ts';
import { paintOf, SAND, type Paint } from './paints.ts';

/** - `rest`: nothing special  - `hole`: a piece is missing  - `full`: in its colours  - `glow`: a hint  - `no`: not this one */
export type LandLook = 'rest' | 'hole' | 'full' | 'glow' | 'no';

export interface BoardProps {
  map: string;
  frame: Frame;
  /** How a land looks. */
  look(id: string): LandLook;
  /** Empty places show the colour of what belongs there. */
  colours?: boolean;
  /** Where it was seen from before it came closer. Without it nothing moves. */
  isArriving?: boolean;
  /** Painted on the lands. */
  ground?: ReactNode;
  onTap?(at: { x: number; y: number }, land: string | undefined, event: React.PointerEvent): void;
  className?: string;
  children?: ReactNode;
}

/** Short waves, as shares of the board. Lands lie on top of them. */
const WAVES = [[6, 14], [22, 7], [41, 19], [63, 9], [84, 17], [94, 38], [12, 41], [33, 55], [52, 44], [71, 60], [88, 72], [7, 72], [25, 88], [46, 80], [66, 91], [80, 46], [17, 27], [56, 70]];

export function Board({ map, frame, look, colours = false, isArriving = false, ground, onTap, className, children }: BoardProps) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const shapes = outlineOf(map);
  const { width, height, scale, x, y } = frame;
  const all = useMemo(() => shapes.rest + shapes.lands.map(({ path }) => path).join(''), [shapes]);
  const px = 1 / scale;
  /** The whole map, as it lies when the board opens. */
  const far = Math.max(width / shapes.width, height / shapes.height) / scale;
  return (
    <div className={cx('mp-board', className)} style={{ width: width + 2 * RIM, height: height + 2 * RIM, '--rim': `${RIM}px` } as CSSProperties} dir="ltr">
      <div className="mp-sea">
        <div className="mp-zoom" data-arriving={(isArriving && far < 0.85) || undefined} style={{ '--far': Math.max(0.45, far), transformOrigin: `${(-x * scale * 100) / width + 50}% ${(-y * scale * 100) / height + 50}%` } as CSSProperties}>
          <svg className="mp-lands" width={width} height={height} viewBox={`${x} ${y} ${width / scale} ${height / scale}`} aria-hidden="true" onPointerDown={remember} onPointerUp={(event) => {
            if (!onTap || !isTap(event)) return;
            const box = event.currentTarget.getBoundingClientRect();
            const land = (event.target as Element).closest<SVGElement>('[data-land]')?.dataset.land;
            onTap({ x: x + ((event.clientX - box.x) / box.width) * (width / scale), y: y + ((event.clientY - box.y) / box.height) * (height / scale) }, land, event);
          }}>
            <defs>
              <path id={`${id}all`} d={all} />
              <clipPath id={`${id}land`}>
                <use href={`#${id}all`} />
              </clipPath>
              <linearGradient id={`${id}sand`} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + width / scale} y2={y + height / scale}>
                <stop offset="0" stopColor={SAND.light} />
                <stop offset="0.55" stopColor={SAND.base} />
                <stop offset="1" stopColor="#EED9A9" />
              </linearGradient>
              <Paints id={id} map={map} shapes={shapes} />
            </defs>
            {WAVES.map(([left, top], i) => (
              <path key={i} className="mp-wave" d={wave(x + (left / 100) * (width / scale), y + (top / 100) * (height / scale), px * (i % 3 === 0 ? 11 : 8))} strokeWidth={3 * px} />
            ))}
            <use href={`#${id}all`} className="mp-shallow" strokeWidth={13 * px} />
            <use href={`#${id}all`} fill={SAND.edge} transform={`translate(0 ${3.5 * px})`} />
            <path d={shapes.rest} fill={`url(#${id}sand)`} data-land="" />
            {shapes.lands.map((land) => {
              const now = look(land.id);
              const paint = paintOf(map, land.id, land.tint);
              const fill = now === 'full' || now === 'no' ? `url(#${id}${land.id})` : now === 'rest' ? `url(#${id}sand)` : colours ? paint.light : '#FFFDF4';
              return <path key={land.id} d={land.path} data-land={land.id} data-look={now} className="mp-land" style={{ fill }} />;
            })}
            {ground && <g clipPath={`url(#${id}land)`}>{ground}</g>}
            <path d={shapes.borders} className="mp-borders" strokeWidth={1.8 * px} />
            {shapes.lands.filter(({ id }) => ['hole', 'glow'].includes(look(id))).map((land) => (
              <path key={land.id} d={land.shape} className="mp-dent" data-look={look(land.id)} strokeWidth={(look(land.id) === 'glow' ? 5 : 3) * px} strokeDasharray={look(land.id) === 'glow' ? undefined : `${0.1 * px} ${7 * px}`} style={{ stroke: look(land.id) === 'glow' ? undefined : colours ? paintOf(map, land.id, land.tint).deep : '#C39A5E' }} />
            ))}
          </svg>
          {children}
        </div>
      </div>
    </div>
  );
}

/** One gradient for each colour and land. Light comes from the upper left. */
const Paints = ({ id, map, shapes }: { id: string; map: string; shapes: MapShapes }) =>
  shapes.lands.map((land) => <PaintOn key={land.id} id={`${id}${land.id}`} paint={paintOf(map, land.id, land.tint)} />);
export const PaintOn = ({ id, paint }: { id: string; paint: Paint }) => (
  <linearGradient id={id} x1="0.15" y1="0" x2="0.85" y2="1">
    <stop offset="0" stopColor={paint.light} />
    <stop offset="0.45" stopColor={paint.base} />
    <stop offset="1" stopColor={paint.deep} />
  </linearGradient>
);

const wave = (x: number, y: number, r: number) => `M${x - 2 * r} ${y}q${r} ${-r} ${2 * r} 0t${2 * r} 0`;

/** A finger that slides over the map does not mean anything. */
const started = { x: 0, y: 0 };
const remember = (event: React.PointerEvent) => void Object.assign(started, { x: event.clientX, y: event.clientY });
const isTap = (event: React.PointerEvent) => event.button === 0 && Math.hypot(event.clientX - started.x, event.clientY - started.y) < 14;

/** Where a point of the map is on the board, in pixels. */
export const onBoard = ({ x, y, scale }: Frame, [a, b]: readonly [number, number]) => ({ x: (a - x) * scale, y: (b - y) * scale });
