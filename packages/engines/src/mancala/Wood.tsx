import { memo, useId } from 'react';
import type { Side } from '../kit/match/rules.ts';
import { FRAME, RX, trayEnds, type Layout } from './geometry.ts';

/** Light, colour and depth of each side, laid into the wood around everything that belongs to it. */
const INLAY = [['#8FDBFF', '#1F9BF0', '#1553B5'], ['#FFD58A', '#FF9A1F', '#D4560C']] as const;
const STAR = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
  const [angle, r] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 === 0 ? 14 : 6.6];
  return `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
}).join('L');

/** Everything in hundredths of the distance between two pits. */
const at = (value: number) => Math.round(value * 1000) / 10;

/** Short cuts along an edge, one to the left and one to the right, as they are carved with a knife. */
function zigzag(from: number, to: number, y: number): string {
  const teeth = Math.round((to - from) / 17);
  const step = (to - from) / teeth;
  return `M${from} ${y + 5}` + Array.from({ length: teeth }, (_, i) => `L${from + (i + 0.5) * step} ${y - 5}L${from + (i + 1) * step} ${y + 5}`).join('');
}

export interface WoodProps {
  layout: Layout;
  cols: number;
  /** Who sits below. */
  child: Side;
  /** By side: more than half of all seeds are there. */
  isFull: readonly [boolean, boolean];
}

/** The board, carved from one piece of wood. The light comes from the upper left, so the walls of a pit are dark there and bright below. */
export const Wood = memo(function Wood({ layout, cols, child, isFull }: WoodProps) {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  const [width, height] = [at(layout.width), at(layout.height)];
  const [rx, ry, frame] = [at(RX), at(layout.ry), at(FRAME)];
  const radius = 44;
  const sideAt = (isBelow: boolean) => (isBelow ? child : 1 - child) as Side;
  const groove = (d: string) => (
    <>
      <path d={d} transform="translate(0 2.6)" stroke="#FFC98F" strokeOpacity=".6" />
      <path d={d} stroke="#6E2F14" strokeOpacity=".8" />
    </>
  );
  const middle = (layout.pits[0]!.y + layout.pits[cols]!.y) * 50;
  return (
    <svg className="mc-wood" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2=".55" y2="1">
          <stop offset="0" stopColor="#E59A5B" />
          <stop offset=".4" stopColor="#C8733A" />
          <stop offset="1" stopColor="#A4522A" />
        </linearGradient>
        <linearGradient id={`${id}w`} x1=".2" y1="0" x2=".75" y2="1">
          <stop offset="0" stopColor="#481A0C" />
          <stop offset=".45" stopColor="#7A3517" />
          <stop offset="1" stopColor="#C97B42" />
        </linearGradient>
        <radialGradient id={`${id}f`} cx=".55" cy=".64" r=".62">
          <stop offset="0" stopColor="#B4683A" />
          <stop offset=".6" stopColor="#8F4823" />
          <stop offset="1" stopColor="#6B2D14" />
        </radialGradient>
        {INLAY.map(([light, base, deep], side) => (
          <linearGradient key={side} id={`${id}i${side}`} x1="0" y1="0" x2=".7" y2="1">
            <stop offset="0" stopColor={deep} />
            <stop offset=".5" stopColor={base} />
            <stop offset="1" stopColor={light} />
          </linearGradient>
        ))}
        <clipPath id={`${id}c`}>
          <rect width={width} height={height} rx={radius} />
        </clipPath>
      </defs>
      <rect width={width} height={height} rx={radius} fill="#6B2D14" />
      <g clipPath={url('c')}>
        <rect y={-7} width={width} height={height} rx={radius} fill={url('b')} />
        {/* The rings of the tree, which run along the board and around a knot. */}
        <g fill="none" stroke="#7E3A19" strokeOpacity=".22" strokeWidth="3" strokeLinecap="round">
          {Array.from({ length: Math.ceil(height / 26) }, (_, i) => {
            const y = 14 + i * 26;
            const swing = 9 + (i % 3) * 5;
            return <path key={i} d={`M-10 ${y}C${width * 0.22} ${y - swing} ${width * 0.34} ${y + swing} ${width * 0.52} ${y}S${width * 0.86} ${y - swing} ${width + 10} ${y + 6}`} />;
          })}
        </g>
        <rect x={radius} y={3} width={width - 2 * radius} height={3.4} rx={1.7} fill="#FFE3BE" opacity=".85" />
      </g>
      <g fill="none" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        {groove(zigzag(radius, width - radius, frame * 0.5))}
        {groove(zigzag(radius, width - radius, height - 7 - frame * 0.5))}
        {groove(`M${at(layout.pits[0]!.x) - 38} ${middle}H${at(layout.pits[cols - 1]!.x) + 38}`)}
      </g>
      {layout.trays.map((tray, below) => {
        const side = sideAt(below === 0);
        const box = { x: at(tray.x), y: at(tray.y), width: at(tray.width), height: at(tray.height), rx: at(Math.min(tray.width, tray.height) / 2) };
        const { star } = trayEnds(tray);
        const inner = (by: number, down = 0) => ({ x: box.x + by, y: box.y + by + down, width: box.width - 2 * by, height: box.height - 2 * by, rx: box.rx - by });
        return (
          <g key={below}>
            <rect {...inner(0, 2.5)} fill="#FFD3A1" opacity=".7" />
            <rect {...inner(0)} fill={url(`i${side}`)} />
            <rect {...inner(4.5)} fill={url('w')} />
            <rect {...inner(10, 3)} fill="#8F4823" opacity=".75" />
            <g className="mc-star" data-full={isFull[side] || undefined} style={{ transformOrigin: `${at(star.x)}px ${at(star.y)}px` }}>
              <path d={`M${STAR}Z`} transform={`translate(${at(star.x)} ${at(star.y) + 1.8})`} fill="#4E1D0D" opacity=".6" />
              <path className="mc-star-face" d={`M${STAR}Z`} transform={`translate(${at(star.x)} ${at(star.y)})`} strokeWidth="4" strokeLinejoin="round" />
            </g>
          </g>
        );
      })}
      {layout.pits.map((pit, place) => {
        const [x, y] = [at(pit.x), at(pit.y)];
        return (
          <g key={place}>
            <ellipse cx={x + 0.6} cy={y + 2.6} rx={rx} ry={ry} fill="#FFD3A1" opacity=".75" />
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={url(`i${sideAt(place < cols)}`)} />
            <ellipse cx={x} cy={y} rx={rx - 4.5} ry={ry - 4.5} fill={url('w')} />
            <ellipse cx={x + 1} cy={y + 3} rx={rx - 11} ry={ry - 11} fill={url('f')} />
          </g>
        );
      })}
    </svg>
  );
});
