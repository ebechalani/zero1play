// The table: a wooden board, three sticks, the flag, and the tower to copy under its glass.
import { useId, type CSSProperties } from 'react';
import { RingArt, RingGhost } from './Ring.tsx';
import { SLOPE, type Plan, type RingShape } from './layout.ts';

/** An upright stick around which rings lie. `x` is its middle. */
function Pole({ x, top, floor, width, paint }: { x: number; top: number; floor: number; width: number; paint: string }) {
  const half = width / 2;
  return (
    <>
      <path d={`M${x - half} ${floor}V${top + half}A${half} ${half} 0 0 1 ${x + half} ${top + half}V${floor}A${half} ${half * SLOPE} 0 0 1 ${x - half} ${floor}Z`} fill={paint} />
      <path d={`M${x - half * 0.42} ${top + half * 0.95}V${top + half * 0.95 + Math.min(width * 1.7, (floor - top) * 0.4)}`} stroke="#fff" strokeWidth={width * 0.17} strokeLinecap="round" opacity="0.95" />
    </>
  );
}

const PoleLight = ({ id }: { id: string }) => (
  <linearGradient id={id}>
    <stop offset="0" stopColor="#F3BE79" />
    <stop offset="0.32" stopColor="#FFE6BC" />
    <stop offset="0.7" stopColor="#E3A35F" />
    <stop offset="1" stopColor="#A2653A" />
  </linearGradient>
);

/** A board like a lying One: its upper side, its thick edge, and a round place below each stick. */
export function Board({ plan }: { plan: Plan }) {
  const id = useId();
  const { xs, floor, ring, stick, board } = plan;
  const { left, width, depth, thick } = board;
  const [top, round, margin] = [floor - depth / 2, depth / 2, 14];
  // Flatter than a circle at its ends, because we look from above.
  const reach = Math.min(round * 1.9, width / 6);
  const slab = (y: number) =>
    `M${left + reach} ${y}H${left + width - reach}C${left + width - reach * 0.2} ${y} ${left + width} ${y + depth * 0.2} ${left + width} ${y + depth / 2}S${left + width - reach * 0.2} ${y + depth} ${left + width - reach} ${y + depth}H${left + reach}C${left + reach * 0.2} ${y + depth} ${left} ${y + depth * 0.8} ${left} ${y + depth / 2}S${left + reach * 0.2} ${y} ${left + reach} ${y}Z`;
  const edge = `M${left} ${floor}V${floor + thick}C${left} ${top + depth * 0.8 + thick} ${left + reach * 0.2} ${top + depth + thick} ${left + reach} ${top + depth + thick}H${left + width - reach}C${left + width - reach * 0.2} ${top + depth + thick} ${left + width} ${top + depth * 0.8 + thick} ${left + width} ${floor + thick}V${floor}Z`;
  const pad = (ring.width / 2) * 0.96;
  const box = { left: left - margin, top: top - margin, width: width + 2 * margin, height: depth + thick + 2 * margin };
  return (
    <svg className="tw-art tw-board" viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`} style={box} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE9C2" />
          <stop offset="0.45" stopColor="#F6CB88" />
          <stop offset="1" stopColor="#E2A765" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.3" stopColor="#D9995A" />
          <stop offset="1" stopColor="#9C6238" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D3DCF8" />
        </linearGradient>
      </defs>
      <path d={edge} transform={`translate(${thick * 0.35} ${thick * 0.5})`} fill="#26307A" opacity="0.2" />
      <path d={edge} fill={`url(#${id}b)`} />
      <path d={slab(top)} fill={`url(#${id}a)`} />
      <path d={`M${left + reach * 0.75} ${top + depth + thick * 0.32}H${left + reach * 0.75 + width * 0.16}`} stroke="#FFE3B4" strokeWidth={thick * 0.18} strokeLinecap="round" opacity="0.75" />
      {xs.map((x) => (
        <g key={x}>
          <ellipse cx={x + pad * 0.03} cy={floor + depth * 0.05} rx={pad} ry={pad * SLOPE} fill="#A8693A" opacity="0.4" />
          <ellipse cx={x} cy={floor} rx={pad} ry={pad * SLOPE} fill="#A9B7E2" />
          <ellipse cx={x} cy={floor - depth * 0.035} rx={pad} ry={pad * SLOPE} fill={`url(#${id}c)`} />
          <ellipse cx={x} cy={floor - depth * 0.035} rx={pad * 0.72} ry={pad * 0.72 * SLOPE} fill="#C2CEF4" opacity="0.6" />
          <ellipse cx={x + stick * 0.2} cy={floor} rx={stick * 0.95} ry={stick * 0.95 * SLOPE} fill="#7F8FCB" opacity="0.7" />
        </g>
      ))}
    </svg>
  );
}

export function Poles({ plan: { xs, top, floor, stick } }: { plan: Plan }) {
  const id = useId();
  const box = { left: xs[0] - stick, top: top - 2, width: xs[2] - xs[0] + 2 * stick, height: floor - top + stick };
  return (
    <svg className="tw-art tw-poles" viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`} style={box} aria-hidden="true">
      <defs>
        <PoleLight id={id} />
      </defs>
      {xs.map((x) => (
        <Pole key={x} x={x} top={top} floor={floor} width={stick} paint={`url(#${id})`} />
      ))}
    </svg>
  );
}

/** Where the moving tower goes: a flag behind the stick, and the shadow of the finished tower. */
export function Aim({ plan, pole, shapes }: { plan: Plan; pole: number; shapes: readonly RingShape[] }) {
  const id = useId();
  const { xs, floor, top, ring, col, stick } = plan;
  // Beside the widest ring, so that it can be seen when the tower stands.
  const wide = Math.min(col * 0.5, ring.width * 0.55);
  const size = Math.min(ring.width * 0.36, (floor - top) * 0.3);
  const high = top - size * 0.45;
  const box = { left: wide - size - 8, top: high - 6, width: size + 16, height: floor - high + 12 };
  return (
    <div className="tw-aim" style={{ transform: `translateX(${xs[pole]}px)` }}>
      <svg className="tw-art" viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`} style={box} aria-hidden="true">
        <defs>
          <PoleLight id={`${id}a`} />
          <linearGradient id={`${id}b`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FF9C93" />
            <stop offset="0.45" stopColor="#FF6464" />
            <stop offset="1" stopColor="#D93A58" />
          </linearGradient>
        </defs>
        <Pole x={wide} top={high} floor={floor} width={stick * 0.42} paint={`url(#${id}a)`} />
        <path className="tw-cloth" d={`M${wide - stick * 0.12} ${high + size * 0.1}C${wide - size * 0.35} ${high - size * 0.06} ${wide - size * 0.6} ${high + size * 0.24} ${wide - size} ${high + size * 0.1}L${wide - size * 0.76} ${high + size * 0.4}L${wide - size} ${high + size * 0.72}C${wide - size * 0.6} ${high + size * 0.84} ${wide - size * 0.35} ${high + size * 0.56} ${wide - stick * 0.12} ${high + size * 0.72}Z`} fill={`url(#${id}b)`} />
      </svg>
      {shapes.map((shape, place) => (
        <span key={place} className="tw-spot" style={{ transform: `translateY(${floor - ring.step * (place + 0.5)}px)` }}>
          <RingGhost shape={shape} />
        </span>
      ))}
    </div>
  );
}

/** The tower to copy, under a glass bell so that nobody tries to take it. */
export function Model({ plan, goal, glad, tune }: { plan: Plan; goal: readonly number[]; glad: { rings: readonly number[]; count: number }; tune: number }) {
  const id = useId();
  const { x, floor, scale, box, hasShelf } = plan.model!;
  const shape: RingShape = { width: plan.ring.width * scale, step: plan.ring.step * scale, hole: plan.ring.hole * scale };
  const [middle, foot] = [x - box.left, floor - box.top];
  const stick = plan.stick * scale;
  const [base, tilt] = [box.width / 2 - 4, (box.width / 2 - 4) * SLOPE];
  const thick = box.height - foot - tilt - 3;
  const glass = base * 0.93;
  const arch = Math.min(glass, (foot - 4) * 0.62);
  const bell = `M${middle - glass} ${foot}V${4 + arch}C${middle - glass} ${4 + arch * 0.4} ${middle - glass * 0.58} 4 ${middle} 4S${middle + glass} ${4 + arch * 0.4} ${middle + glass} ${4 + arch}V${foot}`;
  return (
    <>
      <svg className="tw-art tw-under" viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true">
        <defs>
          <PoleLight id={`${id}a`} />
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#D9C8FF" />
            <stop offset="0.5" stopColor="#9B72F8" />
            <stop offset="1" stopColor="#6938D9" />
          </linearGradient>
          <linearGradient id={`${id}c`}>
            <stop offset="0" stopColor="#7A4AE6" />
            <stop offset="0.3" stopColor="#8F62F7" />
            <stop offset="1" stopColor="#47249E" />
          </linearGradient>
        </defs>
        {hasShelf && (
          <g transform={`translate(${middle} ${box.height - 1})`}>
            <rect x={-base * 1.25} y="4" width={base * 2.5} height="16" rx="8" fill="#26307A" opacity="0.2" />
            <rect x={-base * 1.25} y="-3" width={base * 2.5} height="16" rx="8" fill="#B87A45" />
            <rect x={-base * 1.25} y="-5" width={base * 2.5} height="12" rx="6" fill="#F6CB88" />
            <rect x={-base * 1.15} y="-3.5" width={base * 0.7} height="3.5" rx="1.75" fill="#FFF1D6" />
          </g>
        )}
        <path d={bell} fill="#F3F6FF" opacity="0.62" />
        <ellipse cx={middle + 3} cy={foot + thick + 3} rx={base} ry={tilt} fill="#26307A" opacity="0.2" />
        <path d={`M${middle - base} ${foot}V${foot + thick}A${base} ${tilt} 0 0 0 ${middle + base} ${foot + thick}V${foot}Z`} fill={`url(#${id}c)`} />
        <ellipse cx={middle} cy={foot} rx={base} ry={tilt} fill={`url(#${id}b)`} />
        <ellipse cx={middle} cy={foot} rx={shape.width * 0.52} ry={shape.width * 0.52 * SLOPE} fill="#5B2FC4" opacity="0.4" />
      </svg>
      {(['back', 'front'] as const).map((part) => (
        <span key={part} className="tw-copy" data-part={part}>
          {part === 'front' && (
            <svg className="tw-art tw-under" viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true">
              <Pole x={middle} top={foot - shape.step * (goal.length + 0.5)} floor={foot} width={stick} paint={`url(#${id}a)`} />
            </svg>
          )}
          {goal.map((ring, place) => (
            <span key={ring} className="tw-spot" style={{ transform: `translate(${middle}px, ${foot - shape.step * (place + 0.5)}px)` }}>
              <span
                key={tune}
                className="tw-body"
                data-hop={tune > 0 ? 'tune' : undefined}
                data-glad={glad.rings.includes(ring) && glad.count > 0 ? glad.count % 2 : undefined}
                style={{ '--place': place } as CSSProperties}
              >
                <RingArt ring={ring} shape={shape} part={part} />
              </span>
            </span>
          ))}
        </span>
      ))}
      <svg className="tw-art tw-under tw-glass" viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true">
        <path d={bell} fill="none" stroke="#fff" strokeWidth="3" opacity="0.9" />
        <path d={`M${middle - glass * 0.82} ${foot * 0.62}V${4 + arch}C${middle - glass * 0.82} ${4 + arch * 0.6} ${middle - glass * 0.62} ${4 + arch * 0.3} ${middle - glass * 0.4} ${4 + arch * 0.2}`} fill="none" stroke="#fff" strokeWidth={Math.max(4, glass * 0.075)} strokeLinecap="round" opacity="0.9" />
      </svg>
    </>
  );
}
