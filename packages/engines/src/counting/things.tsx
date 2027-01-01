// What lies on the table: things, trays, dots and sums.
import { useEffectEvent, useLayoutEffect, type CSSProperties, type FocusEventHandler, type MouseEventHandler, type ReactNode, type RefObject } from 'react';
import type { Resource } from '@zero1/core';
import { Caption, FitText, Picture, UNKNOWN, usePress, type Paint, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, useT } from '@zero1/i18n';
import { FIVE, type Box, type Spot } from './arrange.ts';
import { NAME, type TrayRoom } from './room.ts';
import { S } from './strings.ts';

const px = (value: number) => `${value.toFixed(1)}px`;
export const placeAt = ({ x, y, width, height }: Box): CSSProperties => ({ left: px(x), top: px(y), width: px(width), height: px(height) });

/** Every hand full has its own colour: on the things, on the numbers and on the basket. */
const fiveOf = (number: number) => Math.floor((number - 1) / FIVE) % 6;

/* ---------- A thing ---------- */

interface ThingProps {
  index: number;
  resource: Resource | undefined;
  spot: Spot;
  size: number;
  /** How much bigger or smaller it is drawn, while things rearrange themselves. */
  zoom: number;
  /** Which one it was, when it is counted. */
  number: number | null;
  isLit?: boolean;
  label: string;
  tabIndex: number;
  onClick: MouseEventHandler;
  onFocus: FocusEventHandler;
}

/** Stands on the table with a soft shadow. Once it is counted, it keeps its number. */
export function Thing({ index, resource, spot, size, zoom, number, isLit, label, tabIndex, onClick, onFocus }: ThingProps) {
  return (
    <button
      type="button"
      className="count-thing"
      data-thing={index}
      data-lit={isLit || undefined}
      aria-label={label}
      tabIndex={tabIndex}
      style={{ width: size, height: size, transform: `translate(${px(spot.x - size / 2)}, ${px(spot.y - size / 2)}) scale(${zoom.toFixed(3)})`, '--size': `${size}px`, '--zoom': zoom } as CSSProperties}
      onClick={onClick}
      onFocus={onFocus}
    >
      <Body resource={resource} tilt={spot.tilt} number={number} />
    </button>
  );
}

/** The picture with its number, and its shadow. They can hop. */
export function Body({ resource, tilt, number }: { resource: Resource | undefined; tilt: number; number: number | null }) {
  const { n } = useLocale();
  return (
    <>
      <i className="count-shadow" />
      <span className="count-hop">
        <Picture resource={resource} still alt="" className="count-picture" style={{ rotate: `${tilt.toFixed(1)}deg` }} />
        {number !== null && (
          <b className="count-bubble" data-five={fiveOf(number)} aria-hidden>
            {n(number)}
          </b>
        )}
      </span>
    </>
  );
}

const HOP: Keyframe[] = [
  { transform: 'none' },
  { transform: 'scale(1.08, 0.9)', offset: 0.16 },
  { transform: 'translateY(-26%) scale(0.96, 1.06)', offset: 0.46 },
  { transform: 'scale(1.07, 0.92)', offset: 0.78 },
  { transform: 'none' },
];
const HOP_SHADOW: Keyframe[] = [{ transform: 'none' }, { transform: 'scale(0.72)', opacity: 0.45, offset: 0.46 }, { transform: 'none', offset: 0.78 }, { transform: 'none' }];

/** A thing answers a touch with a hop, and its shadow stays on the table. */
export function hop(thing: Element | null | undefined, speed: number) {
  const timing = { duration: 460 / speed, easing: 'ease-out' };
  thing?.querySelector('.count-hop')?.animate(HOP, timing);
  thing?.querySelector('.count-shadow')?.animate(HOP_SHADOW, timing);
}

/** At the beginning things drop onto the table, one after the other, in the rhythm of `PieceGrid`. */
export function useArrival(table: RefObject<Element | null>, isReady: boolean, { speed, reducedMotion }: Pick<StageEnv, 'speed' | 'reducedMotion'>, again?: unknown) {
  const arrive = useEffectEvent(() => {
    if (!isReady || reducedMotion) return;
    table.current!.querySelectorAll('.count-hop').forEach((thing, i) => {
      const delay = (Math.min(i, 14) * 38) / speed;
      const timing: KeyframeAnimationOptions = { duration: 360 / speed, delay, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards' };
      thing.animate([{ opacity: 0, transform: 'translateY(-45%) scale(0.7)' }, { opacity: 1, offset: 0.4 }, { transform: 'none' }], timing);
      thing.previousElementSibling!.animate([{ opacity: 0, transform: 'scale(0.4)' }, { transform: 'none' }], timing);
      // Nobody can touch what cannot be seen yet.
      thing.parentElement!.animate({ pointerEvents: ['none', 'none'] }, delay + 80 / speed);
    });
  });
  useLayoutEffect(() => arrive(), [isReady, again]);
}

/** "Count me." */
export function nod(thing: Element | null | undefined, speed: number) {
  thing?.querySelector('.count-hop')?.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '8deg' }, { rotate: '-5deg' }, { rotate: '0deg' }], { duration: 620 / speed, easing: 'ease-in-out' });
}

/* ---------- A tray ---------- */

interface TrayProps {
  room: TrayRoom;
  paint: Paint;
  label: string;
  isLit?: boolean;
  /** Every die lies in one of its own. */
  fields?: readonly Box[];
  children?: ReactNode;
}

/** A shallow vinyl tray with a calm ground, so that things are easy to see in every scene. */
export function Tray({ room, paint, label, isLit, fields = [], children }: TrayProps) {
  const { rim, lip, radius, inside } = room.shape;
  const height = room.height - lip;
  return (
    <div
      className="z1-paint count-tray"
      data-paint={paint}
      data-lit={isLit || undefined}
      role="group"
      aria-label={label}
      style={{ ...placeAt({ ...room, height }), '--rim': px(rim), '--lip': px(lip), '--round': px(radius) } as CSSProperties}
    >
      <span className="count-ground">
        <Stitches width={room.width - 2 * rim} height={height - 2 * rim} radius={radius - rim} thickness={rim * 0.42} />
      </span>
      <div className="count-room" style={placeAt(inside)}>
        {fields.map((field, i) => (
          <i key={i} className="count-field" style={{ ...placeAt(field), borderRadius: field.width * 0.2 }} />
        ))}
        {children}
      </div>
    </div>
  );
}

/** What lies on the table. It is written once, on the rim of all trays together, so that long words have room. */
export function Name({ trays, letters, children }: { trays: readonly TrayRoom[]; letters: number; children: string }) {
  const { radius } = trays[0].shape;
  const [left, right] = [Math.min(...trays.map(({ x }) => x)), Math.max(...trays.map(({ x, width }) => x + width))];
  const box = { x: left + radius * 0.3, y: trays[0].y - letters * NAME.above, width: right - left - radius * 0.6, height: letters * (NAME.above + NAME.below) };
  return (
    // The things have their own names for a screen reader.
    <FitText className="count-name" style={{ ...placeAt(box), fontSize: letters }} aria-hidden>
      <Caption>{children}</Caption>
    </FitText>
  );
}

/** A seam of Ones and Zeros along the edge. */
function Stitches({ width, height, radius, thickness }: { width: number; height: number; radius: number; thickness: number }) {
  const inset = thickness * 1.5;
  const [w, h] = [width - 2 * inset, height - 2 * inset];
  if (w <= 0 || h <= 0) return null;
  const r = Math.min(Math.max(2, radius - inset), w / 2, h / 2);
  const around = 2 * (w + h) - (8 - 2 * Math.PI) * r;
  // One, gap, Zero, gap: a whole number of times, so that no end can be seen.
  const pattern = thickness * 9.6;
  const unit = around / Math.max(1, Math.round(around / pattern)) / 9.6;
  return (
    <svg className="count-stitches" viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <rect x={inset} y={inset} width={w} height={h} rx={r} strokeWidth={thickness} strokeDasharray={`${unit * 2.6} ${unit * 3.5} 0 ${unit * 3.5}`} />
    </svg>
  );
}

/* ---------- Numbers ---------- */

/** Nobody counts more small dots than this. */
export const MOST_DOTS = 10;

/** Between two groups of five in a line there is more room than between two dots. */
const GROUP = FIVE + 0.7;

/** As many dots as a number says, in rows of five. `perLine` groups can stand next to each other. The style around it sets `--dot`, the room of one dot. */
export function Dots({ count, perLine = 1, minRows = 1 }: { count: number; perLine?: number; minRows?: number }) {
  const shape = dotsShape(count, perLine);
  const [cols, rows] = [shape.cols, Math.max(minRows, shape.rows)];
  const groups = Math.ceil(count / FIVE);
  return (
    <svg className="count-dots" viewBox={`0 0 ${cols} ${rows}`} style={{ '--cols': cols, '--rows': rows } as CSSProperties} aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const group = Math.floor(i / FIVE);
        // Below full rows the last one stays in the middle.
        const missing = perLine === 1 && groups > 1 && group === groups - 1 ? (groups * FIVE - count) / 2 : 0;
        return <circle key={i} data-five={group % 6} cx={(group % perLine) * GROUP + (i % FIVE) + 0.5 + missing} cy={Math.floor(group / perLine) + 0.5} r={0.38} />;
      })}
    </svg>
  );
}

/** How much room dots need, in dots. */
export function dotsShape(count: number, perLine: number) {
  const groups = Math.ceil(count / FIVE);
  // A single line ends with its last dot, several lines are as long as a full one.
  const cols = groups <= perLine ? count + Math.max(0, groups - 1) * (GROUP - FIVE) : perLine * GROUP - (GROUP - FIVE);
  return { cols: Math.max(1, cols), rows: Math.max(1, Math.ceil(groups / perLine)) };
}

interface SumProps {
  sign: '+' | '−';
  parts: readonly [number, number];
  /** Fills the empty place. */
  answer: number | null;
  em: number;
  onPress(): void;
}

/** "3 + 2 = ?" In every language it is read from left to right. A touch reads it out. */
export function Sum({ sign, parts, answer, em, onPress }: SumProps) {
  const { n } = useLocale();
  const press = usePress(onPress);
  const t = useT();
  const [a, b] = parts.map((part) => n(part));
  return (
    <button type="button" className="count-sum" dir="ltr" aria-label={t(sign === '+' ? S.plus : S.minus, { a, b })} style={{ fontSize: em }} {...press}>
      <b data-part="0">{a}</b>
      <i>{sign}</i>
      <b data-part="1">{b}</b>
      <i>=</i>
      <span className="count-slot" data-filled={answer !== null || undefined}>
        <FitText key={String(answer)}>{answer === null ? t(UNKNOWN) : n(answer)}</FitText>
      </span>
    </button>
  );
}
