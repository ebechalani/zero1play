/**
 * ZERO and ONE as animated puppets: one inline SVG whose joints are moved by
 * `mascot.css`. The drawing and the poses come from the same code as the still
 * pictures in `static.ts`.
 *
 * Every joint is a few nested groups. The outer one holds its place in the pose and
 * glides when the expression changes. Inside it, `z1m-move` carries the looping motion
 * of the expression, which always starts and ends in the pose itself. Joints that can
 * turn have a third group for that, so that loops move them straight up and down.
 */
import type { Expression } from '@zero1/core';
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Art } from '../kit.ts';
import './mascot.css';
import type { Who } from './parts.ts';
import { CANVAS, figure, type Part } from './poses.ts';

export interface MascotProps {
  who: Who;
  expression?: Expression;
  /** Moves the mouth. Set it while a voice is speaking. */
  talking?: boolean;
  /** Where the eyes look on the screen: -1 is left or up, 1 is right or down. */
  look?: [number, number];
  /** Turns the pose around, for a mascot that stands on the other side. The digit is never mirrored. */
  flip?: boolean;
  /** A still picture: no motion at all. */
  still?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Says who this is to screen readers. Without it the picture counts as decoration. */
  title?: string;
}

/** How long one pose takes to melt into the next. The loops in mascot.css wait this long before they start. */
const EASE_MS = 320;

/** Drawn again only when something about it changes, not with everything around it. */
export const Mascot = memo(function Mascot({ who, expression = 'idle', talking = false, look, flip = false, still = false, className, style, title }: MascotProps) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [first] = useState(expression);
  useSmoothSwitch(ref, expression, still);
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
      className={className ? `z1m ${className}` : 'z1m'}
      style={{ '--z1m-side': flip ? -1 : 1, '--z1m-pace': paceOf(id), ...style } as CSSProperties}
      data-who={who}
      // Only the first value: later ones are set by useSmoothSwitch, together with the easing.
      data-expression={first}
      data-talking={talking || undefined}
      data-looking={look ? true : undefined}
      data-still={still || undefined}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <Joint key={who} id={id} part={figure(who, expression, { flip, look, talking })} />
    </svg>
  );
});

const place = ({ x, y }: Part['at']): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` });

function Joint({ id, part }: { id: string; part: Part }) {
  const { r = 0, sx = 1, sy = 1 } = part.at;
  const content = (
    <>
      {part.draw && <Drawing id={`${id}${part.name}`} shape={part.shape ?? ''} draw={part.draw} />}
      {part.parts?.map((child) => (child.name.startsWith('extra') ? <Extras key={child.name} id={id} part={child} /> : <Joint key={child.name} id={id} part={child} />))}
    </>
  );
  return (
    <g className={`z1m-j z1m-${part.name}`} style={place(part.at)}>
      <g className="z1m-move">
        {part.turns ? (
          <g className="z1m-j" style={{ transform: `rotate(${r}deg) scale(${sx}, ${sy})` }}>
            {content}
          </g>
        ) : (
          content
        )}
      </g>
    </g>
  );
}

/** One drawing. When its shape changes, the old one fades out while the new one pops in. */
const Drawing = memo(
  function Drawing({ id, shape, draw }: { id: string; shape: string; draw: (a: Art) => void }) {
    const now = useMemo(() => {
      const a = new Art(`${id}-${shape}`);
      draw(a);
      return { shape, html: { __html: a.inner() } };
      // `draw` is a new function every time, but it always draws `shape`.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, shape]);
    const before = useLeaving(now);
    return (
      <>
        {before && <g key={before.shape} className="z1m-out" dangerouslySetInnerHTML={before.html} />}
        <g key={now.shape} className={before ? 'z1m-in' : undefined} dangerouslySetInnerHTML={now.html} />
      </>
    );
  },
  (a, b) => a.id === b.id && a.shape === b.shape,
);

/** Confetti, thoughts and the other extras do not travel. They fade in and out where they are. */
function Extras({ id, part }: { id: string; part: Part }) {
  const shape = part.shape ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => ({ ...part, shape }), [shape, id]);
  const before = useLeaving(now);
  const layer = (extras: typeof now, className: string) =>
    extras.parts?.length ? (
      <g key={extras.shape} className={className} style={place(extras.at)}>
        {extras.parts.map((child) => (
          <Joint key={child.name} id={id} part={child} />
        ))}
      </g>
    ) : null;
  return (
    <>
      {before && layer(before, 'z1m-out')}
      {layer(now, 'z1m-in')}
    </>
  );
}

/** Keeps what was just replaced for a moment, so that it can fade out. */
function useLeaving<T>(value: T): T | null {
  const [state, setState] = useState<{ now: T; before: T | null }>({ now: value, before: null });
  if (state.now !== value) setState({ now: value, before: state.now });
  useEffect(() => {
    if (!state.before) return;
    const timer = setTimeout(() => setState((s) => ({ now: s.now, before: null })), EASE_MS);
    return () => clearTimeout(timer);
  }, [state]);
  return state.now === value ? state.before : state.now;
}

/**
 * Swaps the looping motion when the expression changes. A CSS animation that is
 * replaced would jump back to its start, so every joint first glides from where it is.
 */
function useSmoothSwitch(ref: React.RefObject<SVGSVGElement | null>, expression: Expression, still: boolean): void {
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg || svg.dataset.expression === expression) return;
    const quiet = still || document.documentElement.dataset.motion === 'reduced';
    const joints = quiet ? [] : [...svg.querySelectorAll<SVGGElement>('.z1m-move')];
    const before = joints.map((joint) => {
      const { transform, animationName } = getComputedStyle(joint);
      return { transform, animationName };
    });
    svg.dataset.expression = expression;
    joints.forEach((joint, i) => {
      const { transform, animationName } = before[i];
      if (transform === 'none' || transform === '' || animationName === getComputedStyle(joint).animationName) return;
      joint.animate?.([{ transform }, { transform: 'none' }], { duration: EASE_MS, easing: 'ease-out' });
    });
  }, [ref, expression, still]);
}

/** Every mascot breathes and blinks at a slightly different pace, so a group never moves in step. */
function paceOf(id: string): number {
  let hash = 7;
  for (const letter of id) hash = (hash * 31 + letter.charCodeAt(0)) % 997;
  return 0.92 + (hash % 17) / 100;
}
