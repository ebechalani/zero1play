// The window into a small world: everything has its place in the units of the drawing, on every screen.
import { createContext, use, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { FitText, usePress, useStageSize, type StageEnv } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import { Paints } from './paint.tsx';
import { roomOf, type Point, type Room } from './screen.ts';
import { S } from './strings.ts';
import type { Lab } from './useLab.ts';
import './lab.css';

type AnyLab = Lab<unknown>;
const RoomContext = createContext<(Room & { lab: AnyLab }) | null>(null);
export const useRoom = () => use(RoomContext)!;

const style = (values: Record<string, string | number | undefined>) => values as CSSProperties;

export interface WorldProps {
  id: 'water' | 'lock' | 'energy';
  lab: AnyLab;
  env: StageEnv;
  label: Phrase;
  children(room: Room): ReactNode;
}

export function World({ id, lab, env, label, children }: WorldProps) {
  const { t, lang } = useLocale();
  const glass = useRef<HTMLDivElement>(null);
  const size = useStageSize(glass);
  const room = roomOf(size);
  // When the window changes its size, everything is at its new place at once instead of sailing there.
  useLayoutEffect(() => {
    const box = glass.current!;
    box.dataset.still = '';
    box.getBoundingClientRect();
    delete box.dataset.still;
  }, [size.width, size.height]);
  useEffect(() => {
    if (!lab.isFrozen) return;
    const moving = glass.current!.getAnimations({ subtree: true }).filter((one) => one.playState === 'running');
    for (const one of moving) one.pause();
    return () => moving.forEach((one) => one.playState === 'paused' && one.play());
  }, [lab.isFrozen]);
  return (
    <section
      className="lab-stage"
      dir="ltr"
      data-scene={id}
      data-calm={env.reducedMotion || undefined}
      data-narrow={size.width < 560 || undefined}
      aria-label={t(label)}
      style={style({ '--pace': lab.pace })}
      onClick={lab.skip}
    >
      <Paints />
      <div ref={glass} className="lab-glass">
        {size.width > 0 && <RoomContext value={{ ...room, lab }}>{children(room)}</RoomContext>}
      </div>
      <p className="lab-words" lang={lang} dir={env.dir}>
        <FitText key={lab.words.id}>{t(lab.words)}</FitText>
      </p>
    </section>
  );
}

/** Nothing happens on paper. */
const STILL: AnyLab = { state: null, happening: null, words: S.waterScene, touch() {}, glow: [], finger: null, pace: 1, isOver: true, skip() {}, isFrozen: false, later: () => () => {} };

/** The lying drawing of a scene as a picture in a book, so many millimetres wide. */
export function PaperWorld({ width, children }: { width: number; children(room: Room): ReactNode }) {
  const wide = (width / 25.4) * 96;
  const room = roomOf({ width: wide, height: wide / 2 });
  return (
    <div className="lab-stage lab-paper" dir="ltr" data-calm inert style={{ width: `${width}mm`, height: `${width / 2}mm` }}>
      <div className="lab-glass">
        <RoomContext value={{ ...room, lab: STILL }}>{children(room)}</RoomContext>
      </div>
    </div>
  );
}

/** A drawing over the whole window, in the units of the scene. */
export function Layer({ children, className }: { children: ReactNode; className?: string }) {
  const { view } = useRoom();
  return (
    <svg className={cx('lab-layer', className)} viewBox={`${view.left} ${view.top} ${view.width} ${view.height}`} aria-hidden="true">
      {children}
    </svg>
  );
}

const px = (value: number) => `${value.toFixed(2)}px`;
/** Where a point of the scene lies in the window. */
export const usePlace = () => {
  const { view } = useRoom();
  return ([x, y]: Point) => `translate(${px((x - view.left) * view.scale)}, ${px((y - view.top) * view.scale)})`;
};

interface ThingProps {
  /** Its middle. A new place is reached by gliding there. */
  at: Point;
  /** What the drawing covers around its middle. */
  size: Point;
  className?: string;
  children: ReactNode;
  ref?: React.Ref<HTMLDivElement>;
  data?: Record<string, string | undefined>;
}

const Drawing = ({ size: [w, h], scale, children }: { size: Point; scale: number; children: ReactNode }) => (
  <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} style={{ width: px(w * scale), height: px(h * scale) }} aria-hidden="true">
    {children}
  </svg>
);

/** Something that can move by itself and is not touched. */
export function Thing({ at, size, className, children, ref, data }: ThingProps) {
  const { view } = useRoom();
  const place = usePlace();
  return (
    <div ref={ref} className={cx('lab-thing', className)} style={{ transform: place(at) }} {...data}>
      <Drawing size={size} scale={view.scale}>
        {children}
      </Drawing>
    </div>
  );
}

interface SpotProps extends Omit<ThingProps, 'ref'> {
  /** The action of the machine. */
  id: string;
  name: string;
  isRound?: boolean;
  /** Where the hand points, from the middle. */
  hand?: Point;
}

/** Something to touch. It is a real button, however it is drawn. */
export function Spot({ id, name, at, size, className, children, isRound = false, hand = [0, 0], data }: SpotProps) {
  const { view, lab } = useRoom();
  const place = usePlace();
  const press = usePress<HTMLButtonElement>(() => lab.touch(id));
  const { happening } = lab;
  const mine = happening?.action === id ? happening : null;
  return (
    <button
      type="button"
      className={cx('lab-spot', className)}
      data-spot={id}
      data-round={isRound || undefined}
      data-glow={lab.glow.includes(id) || undefined}
      aria-label={name}
      style={style({ transform: place(at), '--w': px(size[0] * view.scale), '--h': px(size[1] * view.scale) })}
      {...press}
      {...data}
    >
      <span className="lab-halo" />
      <span key={mine?.n} className="lab-body" data-answer={mine?.answer}>
        <Drawing size={size} scale={view.scale}>
          {children}
        </Drawing>
      </span>
      {lab.finger === id && (
        <span className="lab-hand" style={{ left: `calc(50% + ${px(hand[0] * view.scale)})`, top: `calc(50% + ${px(hand[1] * view.scale)})` }}>
          <Hand />
        </span>
      )}
    </button>
  );
}

/** A mitten of vinyl that points up. Its tip is at the top in the middle. */
const Hand = () => (
  <svg viewBox="-12 -1 26 34" aria-hidden="true">
    <path d="M-3.4 3.4 a3.4 3.4 0 0 1 6.8 0 V13 h4.2 a5.4 5.4 0 0 1 5.4 5.4 V22 a9.5 9.5 0 0 1 -9.5 9.5 H1 A10 10 0 0 1 -6.8 27.6 L-10.6 21 a3 3 0 0 1 4.6 -3.8 L-3.4 19.4 Z" fill="#1E2A5A" opacity="0.28" transform="translate(1 1.4)" />
    <path d="M-3.4 3.4 a3.4 3.4 0 0 1 6.8 0 V13 h4.2 a5.4 5.4 0 0 1 5.4 5.4 V22 a9.5 9.5 0 0 1 -9.5 9.5 H1 A10 10 0 0 1 -6.8 27.6 L-10.6 21 a3 3 0 0 1 4.6 -3.8 L-3.4 19.4 Z" fill="url(#lab-snow)" stroke="#fff" strokeWidth="0.8" />
    <path d="M5 14 v4 M9 15 v3.4" stroke="#A9B7E2" strokeWidth="1.1" strokeLinecap="round" />
    <rect x="-1.9" y="1.6" width="2" height="6" rx="1" fill="#fff" />
  </svg>
);

/** Small things on their way from one point to another, one after the other: rain, steam, sparks. */
export function Flow({ from, to, look, count = 4, ms = 1200, spread = 0, isOn = true }: { from: Point; to: Point; look: 'rain' | 'snow' | 'steam' | 'spark' | 'drop' | 'used'; count?: number; ms?: number; spread?: number; isOn?: boolean }) {
  const { view } = useRoom();
  const place = usePlace();
  return (
    <div className="lab-flow" data-look={look} data-on={isOn || undefined} style={style({ transform: place(from), '--dx': px((to[0] - from[0]) * view.scale), '--dy': px((to[1] - from[1]) * view.scale), '--ms': `${ms}ms`, '--unit': px(view.scale) })}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ animationDelay: `calc(${(-(i + (i % 2) * 0.35) * ms) / count}ms * var(--pace))`, left: px((count > 1 ? (((i * 3) % count) / (count - 1) - 0.5) * spread : 0) * view.scale) }} />
      ))}
    </div>
  );
}
