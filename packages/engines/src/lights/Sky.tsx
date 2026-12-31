import { useMemo, type CSSProperties, type PointerEvent } from 'react';
import { draw, Drawing, star } from '@zero1/art';
import { createRng } from '@zero1/core';
import type { Plan } from './layout.ts';
import { BALLOONS } from './rooms.ts';

const face = (isAsleep: boolean) =>
  draw(isAsleep ? 'lights-moon-asleep' : 'lights-moon', (a) => {
    a.ball(100, 100, 92, 92, { light: '#FFFBE6', base: '#FFE79A', deep: '#F2BE55', shade: '#C9862F' }, { gloss: false });
    a.dot(48, 140, 15, 12, '#F2BE55', 0.5).dot(150, 60, 18, 15, '#F2BE55', 0.45).dot(124, 162, 10, 8, '#F2BE55', 0.5);
    a.eyes(98, 94, 68, 11, { closed: isAsleep });
    a.cheeks(98, 118, 106, 13);
    a.smile(98, 118, isAsleep ? 22 : 34);
  }, 200, 200);
const [AWAKE, ASLEEP] = [face(false), face(true)];

const LAMPS = ['#FF6B6B', '#FBBF24', '#5CC45A', '#38BDF8', '#FF8FBC', '#A78BFA'];

interface SkyProps {
  plan: Plan;
  seed: number;
  /** So many windows are dark. The darker the house, the more stars can be seen. */
  dark: number;
  windows: number;
  isAsleep: boolean;
  isCalm: boolean;
  onMoon(): void;
}

export function Sky({ plan, seed, dark, windows, isAsleep, isCalm, onMoon }: SkyProps) {
  const stars = useMemo(() => {
    const { width, height, roof, wall, ground, moon, sign, trees, tool } = plan;
    const rng = createRng(seed);
    const isFree = (x: number, y: number) =>
      (y < roof.y - 8 || x < wall.x - 14 - Math.max(0, y - roof.y) * 0.2 || x > wall.x + wall.w + 14) &&
      [{ ...moon, r: moon.r * 1.4 }, { ...sign, r: sign.r * 1.2 }, ...trees].every((one) => Math.hypot(x - one.x, y - one.y) > one.r + 8) && !(x > width - tool * 1.6 && y < tool * 1.6);
    const found: { x: number; y: number; r: number; turn: number }[] = [];
    // On a narrow screen there is little sky, and then there are fewer stars.
    for (let i = 0; i < 400 && found.length < windows + 5; i++) {
      const [x, y] = [rng.int(8, Math.max(9, width - 8)), rng.int(8, Math.max(9, Math.min(ground * 0.72, height)))];
      const r = Math.max(4, Math.min(width, height) * (0.007 + rng.int(0, 9) / 900));
      if (isFree(x, y) && found.every((other) => Math.hypot(other.x - x, other.y - y) > r * 5)) found.push({ x, y, r, turn: rng.int(-20, 20) });
    }
    return found;
  }, [plan, seed, windows]);
  const { moon } = plan;
  const wobble = ({ currentTarget }: PointerEvent<HTMLElement>) => {
    onMoon();
    if (!isCalm) currentTarget.animate([{ rotate: '0deg' }, { rotate: '-12deg' }, { rotate: '9deg' }, { rotate: '0deg' }], { duration: 520, easing: 'ease-in-out' });
  };
  return (
    <>
      <svg className="lo-stars" width={plan.width} height={plan.height} aria-hidden="true">
        {stars.map(({ x, y, r, turn }, i) => (
          <path key={i} d={star(x, y, r, r * 0.45, 4, turn, 0.3)} data-shown={isAsleep || i * windows < dark * stars.length * 0.7 || undefined} style={{ '--late': i % 9 } as CSSProperties} />
        ))}
      </svg>
      <span className="lo-moon" style={{ left: moon.x - moon.r, top: moon.y - moon.r, width: moon.r * 2, height: moon.r * 2 }} onPointerDown={wobble}>
        <Drawing svg={isAsleep ? ASLEEP : AWAKE} />
      </span>
    </>
  );
}

/** A string of lamps below the roof and balloons at both sides say from afar that there is a party. */
export function PartyThings({ plan, isOn }: { plan: Plan; isOn: boolean }) {
  const { roof, wall, cell, ground, sign } = plan;
  const [left, right, y] = [wall.x + 2, wall.x + wall.w - 2, roof.y + roof.h - 2];
  const count = Math.max(6, Math.round(wall.w / Math.max(38, cell.w * 0.42)));
  const step = (right - left) / count;
  const r = Math.min(9, Math.max(4.2, cell.h * 0.075));
  const side = Math.min(wall.x - 8, 130);
  const high = Math.min(side * 1.38, wall.h * 0.8);
  return (
    <>
      {/* On the left there may be the sign already. */}
      {side > 44 && [wall.x - (high / 1.38) * 0.98, wall.x + wall.w + (high / 1.38) * 0.02].slice(sign.hasPost ? 1 : 0).map((x, i) => (
        <Drawing key={x} className="lo-balloons" svg={BALLOONS} style={{ left: x, top: ground - high * (1.24 + i * 0.26), height: high, '--late': i } as CSSProperties} />
      ))}
      <svg className="lo-lamps" width={plan.width} height={plan.height} aria-hidden="true" data-on={isOn || undefined}>
        <path d={`M${left} ${y}${Array.from({ length: count }, () => `q${step / 2} ${r * 1.5} ${step} 0`).join('')}`} />
        {Array.from({ length: count }, (_, i) => (
          <g key={i} transform={`translate(${left + step * (i + 0.5)} ${y + r * 1.5})`} style={{ '--late': i % 4 } as CSSProperties}>
            <circle r={r * 2.3} fill={LAMPS[i % LAMPS.length]} data-glow />
            <circle r={r} fill={LAMPS[i % LAMPS.length]} />
            <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.2} fill="#fff" opacity="0.85" />
          </g>
        ))}
      </svg>
    </>
  );
}
