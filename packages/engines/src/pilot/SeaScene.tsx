// Under water: light from above, a far reef, the ground, a rock with a cave, and the harbour gate.
import { memo } from 'react';
import { createRng } from '@zero1/core';
import { heightAt, type Point } from './flight.ts';
import { pathOf } from './LandScene.tsx';
import { Paints, paint, Shine, VINYL, type Vinyl } from './paint.tsx';
import { SEA, type SeaScene } from './sea.ts';

/** So much more than the sea itself is drawn on both sides. */
export const MARGIN = 70;

export interface SeaView {
  /** The height of the scene that belongs to the upper edge of the window. */
  top: number;
  height: number;
  scale: number;
}

/** The light, and the sky above. It stays where it is. */
export function Water({ top, height, scale, width }: SeaView & { width: number }) {
  const surface = (SEA.top - top) * scale;
  const [w, h] = [width, height * scale];
  return (
    <svg className="pi-layer" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <linearGradient id="pi-deep" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6FD9EE" />
        <stop offset="0.42" stopColor="#2A9FD6" />
        <stop offset="1" stopColor="#1C4FA8" />
      </linearGradient>
      <linearGradient id="pi-ray" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <rect width={w} height={h} fill="#CDEFFC" />
      <rect y={surface} width={w} height={h - surface} fill="url(#pi-deep)" />
      {[0.12, 0.34, 0.62, 0.86].map((share, i) => (
        <path key={share} d={`M${w * share} ${surface} h${h * (0.1 + (i % 2) * 0.05)} L${w * share - h * 0.1} ${surface + h * 0.72} h${-h * (0.16 + (i % 2) * 0.08)} Z`} fill="url(#pi-ray)" />
      ))}
    </svg>
  );
}

/** Corals in the haze. They pass more slowly than what is near. */
export const Reef = memo(function Reef({ seed, length, view }: { seed: number; length: number; view: SeaView }) {
  const rng = createRng(seed + 5);
  const [width, bottom] = [length + 2 * MARGIN, view.top + view.height];
  return (
    <svg viewBox={`${-MARGIN} ${view.top} ${width} ${view.height}`} width={width * view.scale} height={view.height * view.scale} aria-hidden="true">
      <g fill="#1F6FB8" opacity="0.5">
        {Array.from({ length: Math.ceil(width / 17) }, (_, i) => {
          const x = -MARGIN + i * 17 + rng.next() * 8;
          const high = 7 + rng.next() * 15;
          const base = 72;
          if (i % 3 === 0) return <ellipse key={i} cx={x} cy={base + 8} rx={14 + rng.next() * 6} ry={high + 6} />;
          return (
            <g key={i}>
              {[-3.6, 0, 3.8].map((side, k) => {
                const top = base - high * [0.62, 1, 0.76][k];
                return (
                  <g key={side}>
                    <rect x={x + side - 0.9} y={top} width="1.8" height={base + 10 - top} rx="0.9" />
                    <circle cx={x + side} cy={top} r={k === 1 ? 2.3 : 1.8} />
                  </g>
                );
              })}
            </g>
          );
        })}
        <rect x={-MARGIN} y="74" width={width} height={bottom - 70} />
      </g>
    </svg>
  );
});

const CORALS: Vinyl[] = ['coral', 'pink', 'purple', 'orange'];

function Plant({ x, y, kind, size, color }: Point & { kind: number; size: number; color: Vinyl }) {
  const P = 'pi-sea';
  return (
    <g transform={`translate(${x} ${y + 0.8}) scale(${size})`}>
      {kind === 0 && (
        <g className="pi-sway">
          {[-2.2, 0, 2.3].map((side, i) => (
            <path key={side} d={`M${side} 0 q${i === 1 ? -2 : 2} ${-3 - i} 0 ${-6 - i} t0 ${-5}`} fill="none" stroke={i === 1 ? VINYL.leaf[2] : VINYL.leaf[1]} strokeWidth="1.7" strokeLinecap="round" />
          ))}
        </g>
      )}
      {kind === 1 && (
        <g>
          <rect x="-0.9" y="-7.6" width="1.8" height="8" rx="0.9" fill={paint(P, color)} />
          <rect x="-4" y="-5" width="1.6" height="5.4" rx="0.8" fill={paint(P, color)} />
          <rect x="2.3" y="-6" width="1.6" height="6.4" rx="0.8" fill={paint(P, color)} />
          <circle cx="0" cy="-8" r="1.5" fill={paint(P, color)} />
          <circle cx="-3.2" cy="-5.4" r="1.3" fill={paint(P, color)} />
          <circle cx="3.1" cy="-6.4" r="1.3" fill={paint(P, color)} />
        </g>
      )}
      {kind === 2 && (
        <g>
          <ellipse cx="0" cy="-1" rx="4.2" ry="2.8" fill={paint(P, 'slate')} />
          <Shine x={-1.6} y={-2.6} rx={0.9} opacity={0.6} />
        </g>
      )}
    </g>
  );
}

export const SeaGround = memo(function SeaGround({ scene, view }: { scene: SeaScene; view: SeaView }) {
  const { ground, rock, length, round, gate } = scene;
  const P = 'pi-sea';
  const rng = createRng(round.seed + 6);
  const [width, bottom] = [length + 2 * MARGIN, view.top + view.height + 2];
  const line = pathOf([{ x: -MARGIN, y: ground[0].y }, ...ground, { x: length + MARGIN, y: ground[ground.length - 1].y }]);
  const waves = Array.from({ length: Math.ceil(width / 8) }, () => 'q2 -1.8 4 0 t4 0').join(' ');
  return (
    <svg viewBox={`${-MARGIN} ${view.top} ${width} ${view.height}`} width={width * view.scale} height={view.height * view.scale} aria-hidden="true">
      <Paints prefix={P} colors={[...CORALS, 'leaf', 'slate', 'wood', 'yellow', 'ink', 'snow']} />
      <linearGradient id="pi-sand" x1="0" y1="50" x2="0" y2={bottom} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#FFE9C2" />
        <stop offset="0.6" stopColor="#F2C078" />
        <stop offset="1" stopColor="#C98A4B" />
      </linearGradient>
      <linearGradient id="pi-rock" x1="0" y1="0" x2="0" y2="60" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#B7A6E8" />
        <stop offset="1" stopColor="#5B4AA8" />
      </linearGradient>
      <path d={`M${-MARGIN} ${SEA.top} ${waves} V${SEA.top + 2.4} H${-MARGIN} Z`} fill="#fff" opacity="0.55" />
      {rock && (
        <>
          {/* It is dark inside. */}
          <path d={`${pathOf(rock)} L${rock[rock.length - 1].x} 74 L${rock[0].x} 74 Z`} fill="#141C44" opacity="0.34" />
          <path d={`${pathOf(rock)} Q${rock[rock.length - 1].x - 6} ${SEA.top - 9} ${rock[rock.length - 1].x - 30} ${SEA.top - 7} T${rock[0].x + 22} ${SEA.top - 6} Q${rock[0].x + 3} ${SEA.top - 7} ${rock[0].x} ${SEA.top} Z`} fill="url(#pi-rock)" />
          <path d={pathOf(rock.slice(4, -4))} fill="none" stroke="#2F2470" strokeWidth="2" opacity="0.4" strokeLinejoin="round" transform="translate(0 -1)" />
          {[0.24, 0.42, 0.6, 0.76].map((share, i) => (
            <ellipse key={share} cx={rock[0].x + 84 * share} cy={16 + ((i * 9) % 14)} rx={4 - (i % 2)} ry="2" fill="#fff" opacity="0.16" />
          ))}
          <path d={`M${rock[0].x + 4} ${SEA.top - 4} Q${rock[0].x + 40} ${SEA.top - 13} ${rock[0].x + 80} ${SEA.top - 4}`} stroke={VINYL.leaf[1]} strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      )}
      {/* The rock where the journey begins. */}
      <path d={`M${-MARGIN} 5 H-6 C2 5 4.4 10 3.6 18 C2.8 27 0.6 32 1.4 42 C2.2 52 6 60 6 ${bottom} H${-MARGIN} Z`} fill="url(#pi-rock)" />
      <path d={`M${-MARGIN} 5 H-6 Q0 5 2 8`} stroke={VINYL.leaf[1]} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d={`${line} V${bottom} H${-MARGIN} Z`} fill="url(#pi-sand)" />
      <path d={line} fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.55" transform="translate(0 0.6)" />
      <path d={line} fill="none" stroke="#C98A4B" strokeWidth="2" opacity="0.28" transform="translate(0 5)" />
      {Array.from({ length: Math.floor((gate.x - 24) / 10) }, (_, i) => {
        const x = 12 + i * 10 + rng.next() * 6;
        const [kind, size, color] = [rng.int(0, 2), 0.6 + rng.next() * 0.45, rng.pick(CORALS)];
        const isTaken = scene.things.some((thing) => Math.abs(thing.x - x) < 6) || (scene.whale && Math.abs(scene.whale.x - x) < 25);
        return isTaken ? null : <Plant key={i} x={x} y={heightAt(ground, x)} kind={kind} size={size} color={color} />;
      })}
      <GateBack gate={gate} />
    </svg>
  );
});

const DOOR = { x: 10, rx: 5.6, ry: 11 };

const GateBack = ({ gate }: { gate: Point }) => (
  <g transform={`translate(${gate.x + DOOR.x} ${gate.y})`}>
    <ellipse rx={DOOR.rx} ry={DOOR.ry} fill="#141C44" />
    <ellipse className="pi-glow" rx={DOOR.rx} ry={DOOR.ry} fill="#FFE08A" />
    <path d={`M0 ${-DOOR.ry} A${DOOR.rx} ${DOOR.ry} 0 0 0 0 ${DOOR.ry}`} fill="none" stroke={paint('pi-sea', 'yellow')} strokeWidth="3" />
  </g>
);

/** What stands in front of the submarine when it goes in: the wall, half of the ring, and the shutter while the gate is closed. */
export const GateFront = memo(function GateFront({ scene, view, open }: { scene: SeaScene; view: SeaView; open: readonly boolean[] }) {
  const { gate, length } = scene;
  const P = 'pi-gate';
  const [width, bottom] = [length + 2 * MARGIN, view.top + view.height + 2];
  const { x, rx, ry } = DOOR;
  const isOpen = open.every(Boolean);
  return (
    <svg viewBox={`${-MARGIN} ${view.top} ${width} ${view.height}`} width={width * view.scale} height={view.height * view.scale} aria-hidden="true" data-open={isOpen || undefined}>
      <Paints prefix={P} colors={['yellow', 'coral', 'slate', 'snow', 'leaf', 'turquoise', 'ink']} />
      <linearGradient id="pi-wall" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stopColor="#FFB3A9" />
        <stop offset="0.3" stopColor="#FF6B6B" />
        <stop offset="1" stopColor="#C43C62" />
      </linearGradient>
      <g transform={`translate(${gate.x + x} ${gate.y})`}>
        <path d={`M0 ${3 - gate.y} H${length} V${bottom - gate.y} H0 V${ry} A${rx} ${ry} 0 0 0 0 ${-ry} Z`} fill="url(#pi-wall)" />
        <path d={`M6 ${3 - gate.y} H${length} V${9 - gate.y} H6 Q0 ${9 - gate.y} 0 ${6 - gate.y} Q0 ${3 - gate.y} 6 ${3 - gate.y} Z`} fill={paint(P, 'snow')} />
        <path d={`M0 ${-ry} A${rx} ${ry} 0 0 1 0 ${ry}`} fill="none" stroke={paint(P, 'yellow')} strokeWidth="3" />
        <g className="pi-shutter">
          <ellipse rx={rx - 1.2} ry={ry - 1.4} fill={paint(P, 'turquoise')} />
          <path d={`M0 ${-ry + 1.6} V${ry - 1.6} M${-rx + 1.4} -3.4 H${rx - 1.4} M${-rx + 1.4} 3.4 H${rx - 1.4}`} stroke="#0B6470" strokeWidth="0.8" opacity="0.55" />
          <ellipse rx="1.6" ry="2.6" fill={paint(P, 'snow')} />
        </g>
        {/* One lamp for everything that has to be found. */}
        {open.map((isOn, i) => {
          const y = (i - (open.length - 1) / 2) * 5.4;
          return (
            <g key={i} transform={`translate(${rx + 6.4} ${y})`}>
              <circle r="2.5" fill={paint(P, 'ink')} />
              <circle r="1.7" fill={isOn ? paint(P, 'yellow') : '#3B4A86'} />
              {isOn && <circle r="3.6" fill="#FFE08A" opacity="0.35" />}
            </g>
          );
        })}
      </g>
    </svg>
  );
});
