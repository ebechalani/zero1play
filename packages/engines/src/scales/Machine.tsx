// The balance itself: a foot, a pillar, a beam that turns, and the round window with the needle.
import { memo, type RefObject } from 'react';
import type { Machine as Shape } from './layout.ts';

/** The colours of the balance. */
const Paints = () => (
  <defs>
    <linearGradient id="scales-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7de8da" /><stop offset="0.38" stopColor="#21bfae" /><stop offset="1" stopColor="#0b7f80" /></linearGradient>
    <linearGradient id="scales-foot" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stopColor="#8df0e2" /><stop offset="0.35" stopColor="#1fbdac" /><stop offset="1" stopColor="#0b7a7c" /></linearGradient>
  </defs>
);

/** Foot and pillar. They never move. */
export const Stand = memo(function Stand({ machine: { width, height, foot, pivot, beam }, hasScreen }: { machine: Shape; hasScreen: boolean }) {
  const wide = hasScreen ? width * 0.94 : Math.min(width * 0.5, height * 0.8);
  const x = (width - wide) / 2;
  const top = height - foot;
  const thick = beam * 2;
  const skirt = Math.max(0, top - pivot.y);
  return (
    <svg className="scales-stand" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <Paints />
      <ellipse cx={width / 2 + foot * 0.08} cy={height - foot * 0.03} rx={wide * 0.52} ry={foot * 0.13} fill="#1e2a5a" opacity="0.2" />
      {/* The pillar grows wider towards the foot, like a tree. */}
      <path d={`M${pivot.x - thick * 0.6} ${pivot.y}h${thick * 1.2}C${pivot.x + thick * 0.7} ${pivot.y + skirt * 0.6} ${pivot.x + thick * 1.1} ${top} ${pivot.x + thick * 2.3} ${top + foot * 0.12}h${-thick * 4.6}C${pivot.x - thick * 1.1} ${top} ${pivot.x - thick * 0.7} ${pivot.y + skirt * 0.6} ${pivot.x - thick * 0.6} ${pivot.y}Z`} fill="url(#scales-post)" />
      <rect x={x} y={top + foot * 0.06} width={wide} height={foot * 0.86} rx={foot * 0.4} fill="#0a6468" />
      <rect x={x} y={top} width={wide} height={foot * 0.86} rx={foot * 0.4} fill="url(#scales-foot)" />
      <rect x={x + foot * 0.4} y={top + foot * (hasScreen ? 0.055 : 0.14)} width={wide * 0.24} height={foot * (hasScreen ? 0.05 : 0.13)} rx={foot * 0.06} fill="#fff" opacity="0.75" />
    </svg>
  );
});

/** The beam: a long One with a Zero at each end. It is drawn level and turned around its middle. */
export const Beam = memo(function Beam({ machine: { arm, beam, pivot }, ref }: { machine: Shape; ref: RefObject<HTMLDivElement | null> }) {
  const knob = beam * 0.95;
  const wide = 2 * (arm + knob);
  const high = knob * 2.2;
  const middle = high / 2;
  return (
    <div ref={ref} className="scales-beam" style={{ left: pivot.x - wide / 2, top: pivot.y - middle, width: wide, height: high }} aria-hidden>
      <svg width={wide} height={high} viewBox={`0 0 ${wide} ${high}`}>
        <defs>
          <linearGradient id="scales-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffeeb0" /><stop offset="0.4" stopColor="#fbbf24" /><stop offset="1" stopColor="#e5821a" /></linearGradient>
          <radialGradient id="scales-knob" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.45" stopColor="#fbbf24" /><stop offset="1" stopColor="#d96f12" /></radialGradient>
        </defs>
        <rect x={knob} y={middle - beam / 2} width={2 * arm} height={beam} rx={beam / 2} fill="url(#scales-beam)" />
        <rect x={knob * 2.4} y={middle - beam * 0.32} width={arm * 0.5} height={beam * 0.17} rx={beam * 0.09} fill="#fff" opacity="0.8" />
        {[knob, wide - knob].map((x) => (
          <g key={x}>
            <circle cx={x} cy={middle} r={knob} fill="url(#scales-knob)" />
            <ellipse cx={x - knob * 0.32} cy={middle - knob * 0.42} rx={knob * 0.26} ry={knob * 0.15} transform={`rotate(-30 ${x - knob * 0.32} ${middle - knob * 0.42})`} fill="#fff" opacity="0.85" />
          </g>
        ))}
      </svg>
    </div>
  );
});

/** The window in the middle. The needle points to the green field when both sides weigh the same. */
export const Dial = memo(function Dial({ machine: { dial, pivot }, isLevel, needle }: { machine: Shape; isLevel: boolean; needle: RefObject<HTMLSpanElement | null> }) {
  const at = (degrees: number, radius: number) => `${50 + radius * Math.sin((degrees * Math.PI) / 180)} ${66 - radius * Math.cos((degrees * Math.PI) / 180)}`;
  const field = (from: number, to: number) => `M${at(from, 49)}A49 49 0 0 1 ${at(to, 49)}L${at(to, 33)}A33 33 0 0 0 ${at(from, 33)}Z`;
  return (
    <span className="scales-dial" data-level={isLevel || undefined} style={{ left: pivot.x - dial, top: pivot.y - dial, width: dial * 2, height: dial * 2 }}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <defs>
          <radialGradient id="scales-ring" cx="0.34" cy="0.26" r="0.85"><stop offset="0" stopColor="#ffd9d3" /><stop offset="0.42" stopColor="#ff6b6b" /><stop offset="1" stopColor="#c93656" /></radialGradient>
          <radialGradient id="scales-glass" cx="0.36" cy="0.24" r="0.95"><stop offset="0" stopColor="#fff" /><stop offset="0.6" stopColor="#f3f6ff" /><stop offset="1" stopColor="#cdd8f3" /></radialGradient>
          <clipPath id="scales-window"><circle cx="50" cy="50" r="38" /></clipPath>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#scales-ring)" />
        <circle cx="50" cy="51" r="39" fill="#8e2448" opacity="0.5" />
        <circle cx="50" cy="50" r="38" fill="url(#scales-glass)" />
        <g clipPath="url(#scales-window)">
          <path className="scales-field" d={field(-11, 11)} fill="#5cc45a" />
          <path d={`${field(-46, -14)}${field(14, 46)}`} fill="#ffd36b" />
        </g>
        <path d="M16 42A36 36 0 0 1 40 13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      </svg>
      <span ref={needle} className="scales-needle">
        <svg viewBox="0 0 100 100" aria-hidden>
          <path d="M50 22c2.4 0 4 1.6 4.3 4l3 40a7.3 7.3 0 0 1-14.6 0l3-40c.3-2.4 1.9-4 4.3-4Z" fill="#1e2a5a" />
          <circle cx="50" cy="66" r="9.5" fill="#2b3a7c" />
          <ellipse cx="47" cy="62.5" rx="3" ry="2" fill="#fff" opacity="0.7" />
        </svg>
      </span>
    </span>
  );
});

/** One half of a bowl: `back` lies behind what is in it, `front` hides the lower part of it. */
export const Bowl = memo(function Bowl({ part, machine: { bowl: { width, depth } }, side }: { part: 'back' | 'front'; machine: Shape; side: 'left' | 'right' }) {
  const rim = depth * 0.22;
  const high = depth * 1.35;
  const id = `scales-bowl-${side}`;
  return (
    <svg className="scales-bowl" data-part={part} width={width} height={high} viewBox={`0 0 ${width} ${high}`} aria-hidden>
      {part === 'back' ? (
        <>
          <ellipse cx={width / 2} cy={rim} rx={width / 2} ry={rim} fill="#0b7a7c" />
          <ellipse cx={width / 2} cy={rim * 1.15} rx={width / 2 - rim * 0.45} ry={rim * 0.72} fill="#0a5f68" />
        </>
      ) : (
        <>
          <defs>
            <linearGradient id={id} x1="0.05" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#9af3e6" /><stop offset="0.34" stopColor="#25c3b1" /><stop offset="1" stopColor="#0b8285" /></linearGradient>
          </defs>
          {/* The peg that stands on the beam. */}
          <rect x={width / 2 - depth * 0.17} y={depth * 0.8} width={depth * 0.34} height={depth * 0.55} rx={depth * 0.1} fill="#e5821a" />
          <path d={`M0 ${rim}A${width / 2} ${rim} 0 0 0 ${width} ${rim}C${width} ${depth * 0.72} ${width * 0.8} ${depth} ${width * 0.64} ${depth}H${width * 0.36}C${width * 0.2} ${depth} 0 ${depth * 0.72} 0 ${rim}Z`} fill={`url(#${id})`} />
          <path d={`M${width} ${rim}C${width} ${depth * 0.72} ${width * 0.8} ${depth} ${width * 0.64} ${depth}H${width * 0.4}C${width * 0.7} ${depth * 0.94} ${width * 0.9} ${depth * 0.72} ${width} ${rim}Z`} fill="#07656b" opacity="0.5" />
          <path d={`M${width * 0.07} ${rim * 2}C${width * 0.1} ${depth * 0.55} ${width * 0.16} ${depth * 0.68} ${width * 0.23} ${depth * 0.76}`} fill="none" stroke="#fff" strokeWidth={depth * 0.07} strokeLinecap="round" opacity="0.75" />
        </>
      )}
    </svg>
  );
});
