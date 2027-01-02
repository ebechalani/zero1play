import { useLayoutEffect, useMemo, useRef } from 'react';
import { drawGlow, patchesOn, shapesOf } from './glow.ts';
import { placed, type LightPlan } from './layout.ts';
import { LAMPS, type Lights } from './spots.ts';

/** Milliseconds until a lamp has its new brightness. */
const FADING = 260;
const MOST_PIXELS = 90_000;
const BEAMS = ['#FF4A4A', '#3CF05C', '#4668FF'];

/** The white cloth with the three patches of light. It changes softly, and only when a lamp does. */
export function Cloth({ plan: { wall }, lights, steps, isCalm, speed }: { plan: LightPlan; lights: Lights; steps: number; isCalm: boolean; speed: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const zoom = Math.min(1, Math.sqrt(MOST_PIXELS / (wall.width * wall.height)));
  const [width, height] = [Math.round(wall.width * zoom), Math.round(wall.height * zoom)];
  const shapes = useMemo(() => shapesOf(width, height), [width, height]);
  const shown = useRef<Lights>([0, 0, 0]);
  const paint = useRef<(now: Lights) => void>(() => {});
  useLayoutEffect(() => {
    paint.current = (now) => {
      shown.current = now;
      const context = canvas.current!.getContext('2d')!;
      const image = context.createImageData(width, height);
      drawGlow(image, shapes, now, steps);
      context.putImageData(image, 0, 0);
    };
    paint.current(shown.current);
  }, [width, height, shapes, steps]);
  // It stops in the same moment as the game goes, like `useGameLoop`.
  useLayoutEffect(() => {
    if (isCalm) return paint.current(lights);
    const from = shown.current;
    let start = 0;
    let frame = requestAnimationFrame(function tick(now) {
      start ||= now;
      const share = Math.min(1, ((now - start) * speed) / FADING);
      paint.current(from.map((step, lamp) => step + (lights[lamp] - step) * share));
      if (share < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [lights, isCalm, speed]);
  return <canvas ref={canvas} width={width} height={height} className="mix-cloth" style={placed(wall)} aria-hidden />;
}

/** Rays from the lamps to the cloth. */
export function Beams({ plan, lights, steps, width, height }: { plan: LightPlan; lights: Lights; steps: number; width: number; height: number }) {
  const { wall, lamps, lamp } = plan;
  return (
    <svg className="mix-beams" viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <defs>
        {LAMPS.map((name, i) => (
          <linearGradient key={name} id={`mix-beam-${name}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={BEAMS[i]} stopOpacity="0.62" />
            <stop offset="0.5" stopColor={BEAMS[i]} stopOpacity="0.16" />
            <stop offset="1" stopColor={BEAMS[i]} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {patchesOn(wall.width, wall.height).map(({ x, y, radius }, i) => {
        const [left, right] = [wall.x + x - radius * 0.96, wall.x + x + radius * 0.96];
        const middle = lamps[i].x + lamps[i].width / 2;
        const foot = lamps[i].y + lamp * 0.16;
        return <path key={i} d={`M${middle - lamp * 0.2} ${foot}L${left} ${y}H${right}L${middle + lamp * 0.2} ${foot}Z`} fill={`url(#mix-beam-${LAMPS[i]})`} style={{ opacity: lights[i] / steps }} />;
      })}
    </svg>
  );
}

/** One half of the curtain, with folds that hang down. */
const Curtain = ({ side, width, height }: { side: 'left' | 'right'; width: number; height: number }) => (
  <svg className="mix-curtain" data-side={side} viewBox="0 0 100 300" preserveAspectRatio="none" style={{ width, height }} aria-hidden>
    <path d="M0 0H100C98 90 88 150 58 196C46 214 46 240 52 300H0Z" fill="#A3204A" />
    <path d="M0 0H92C92 90 80 146 52 192C40 212 40 240 46 300H0Z" fill="#D93A55" />
    {[14, 38, 62].map((x, i) => <path key={x} d={`M${x} 0C${x} 100 ${x - 2 - i * 5} 160 ${x - 6 - i * 10} 200C${x - 8 - i * 11} 230 ${x - 6 - i * 10} 260 ${x - 5 - i * 9} 300H${x + 7 - i * 9}C${x + 4 - i * 9} 260 ${x + 4 - i * 9} 230 ${x + 6 - i * 9} 205C${x + 10 - i * 4} 160 ${x + 13} 100 ${x + 13} 0Z`} fill="#8E1745" opacity="0.5" />)}
    <path d="M7 0C7 90 6 150 5 190" stroke="#FF9C9C" strokeWidth="4" strokeLinecap="round" opacity="0.7" fill="none" />
    <path d="M0 192C24 206 40 204 54 190L60 200C44 218 22 218 0 206Z" fill="#FBBF24" />
  </svg>
);

/** What stands around the cloth: the curtain, a golden arch with little lamps, and the boards of the stage. */
export function House({ plan: { wall, floor }, width, height }: { plan: LightPlan; width: number; height: number }) {
  const curtain = wall.x * 2.2;
  const valance = Math.max(14, wall.height * 0.075);
  const waves = Math.max(5, Math.round(width / (valance * 2.6)));
  return (
    <>
      <Curtain side="left" width={curtain} height={floor + wall.height * 0.05} />
      <Curtain side="right" width={curtain} height={floor + wall.height * 0.05} />
      <svg className="mix-valance" viewBox={`0 0 ${waves * 40} 40`} preserveAspectRatio="none" style={{ height: valance * 1.5 }} aria-hidden>
        {Array.from({ length: waves }, (_, i) => (
          <g key={i} transform={`translate(${i * 40} 0)`}>
            <path d="M0 0H40V20A20 18 0 0 1 0 20Z" fill="#FBBF24" />
            <path d="M0 0H40V16A20 18 0 0 1 0 16Z" fill="#C12C50" />
            <path d="M0 0H33V15A18 16 0 0 1 0 16Z" fill="#E4475E" />
          </g>
        ))}
      </svg>
      <span className="mix-boards" style={{ top: floor, height: height - floor }} aria-hidden />
    </>
  );
}
