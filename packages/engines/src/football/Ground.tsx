// What is painted on the grass while somebody aims: the arrow, the rubber band and dotted lines.
import { useId, type ReactNode, type Ref } from 'react';
import { powerOf } from './shots.ts';
import { BALL, SHAPES, type Aim, type Pitch, type Spot } from './pitch.ts';
import type { Place } from './place.ts';
import type { Aiming } from './useAiming.ts';

/** More dots are never needed. */
export const DOTS = 24;
/** Half a unit of dotted line has one dot. */
export const GAP = 0.5;
const ARROW = { from: 0.52, short: 0.9, long: 2.6 };
export const arrowLength = (power: number) => ARROW.short + (ARROW.long - ARROW.short) * power;

/** The arrow points up from the ball. `length` is that of its shaft and its head together. */
const Arrow = ({ length = 1, className, fill }: { length?: number; className?: string; fill?: string }) => (
  <g className={className} fill={fill}>
    <rect className="fb-shaft" x="-0.17" y="-1" width="0.34" height="1" rx="0.1" style={{ transform: `translateY(${-ARROW.from}px) scaleY(${length - 0.55})` }} />
    <path className="fb-head" d="M0 -0.62Q0.09 -0.62 0.15 -0.52L0.47 -0.02Q0.56 0.14 0.38 0.14H-0.38Q-0.56 0.14 -0.47 -0.02L-0.15 -0.52Q-0.09 -0.62 0 -0.62Z" style={{ transform: `translateY(${-ARROW.from - length + 0.6}px)` }} />
  </g>
);

export interface Marks {
  aim: SVGGElement;
  band: SVGGElement;
  dots: SVGGElement;
}

/** Shows the aim and the first part of its way, or nothing. */
export function showAim({ aim: group, band, dots }: Marks, pitch: Pitch, aiming: Aiming | null, way: Spot[]): void {
  group.style.opacity = aiming ? '1' : '0';
  [...dots.children].forEach((dot, i) => {
    const { style } = dot as SVGElement;
    style.opacity = way[i] ? String(1 - i / (way.length + 1)) : '0';
    if (way[i]) style.transform = `translate(${way[i].x.toFixed(3)}px, ${way[i].y.toFixed(3)}px)`;
  });
  band.style.opacity = aiming && aiming.pull > 0.4 ? '1' : '0';
  if (!aiming) return;
  const { aim, pull } = aiming;
  const power = powerOf(pitch, aim.speed);
  const length = arrowLength(power);
  group.style.transform = `rotate(${aim.angle.toFixed(2)}deg)`;
  group.style.setProperty('--power', power.toFixed(3));
  for (const shaft of group.querySelectorAll<SVGElement>('.fb-shaft')) shaft.style.transform = `translateY(${-ARROW.from}px) scaleY(${(length - 0.55).toFixed(3)})`;
  for (const head of group.querySelectorAll<SVGElement>('.fb-head')) head.style.transform = `translateY(${(-ARROW.from - length + 0.6).toFixed(3)}px)`;
  band.style.transform = group.style.transform;
  band.style.setProperty('--pull', pull.toFixed(3));
}

interface GroundProps {
  place: Place;
  pitch: Pitch;
  marks: { aim: Ref<SVGGElement>; dots: Ref<SVGGElement> };
  /** Where the last shot went. */
  trail: Spot[];
  /** One good shot, when somebody asked for help. */
  tip: { aim: Aim; way: Spot[] } | null;
}

/** Painted flat on the grass, so everything is squeezed as the grass is. */
const Flat = ({ place, children }: { place: Place; children: ReactNode }) => {
  const { width, depth } = SHAPES[place.shape];
  return (
    <svg className="fb-ground" viewBox={`0 0 ${width} ${depth}`} preserveAspectRatio="none" style={{ width: width * place.unit, height: depth * place.unit * place.tilt }} aria-hidden="true">
      {children}
    </svg>
  );
};

/** The rubber band behind the ball. It is above the boards, because the ball often lies close to them. */
export const Band = ({ place, pitch: { ball }, band }: { place: Place; pitch: Pitch; band: Ref<SVGGElement> }) => (
  <Flat place={place}>
    <g style={{ transform: `translate(${ball.x}px, ${ball.y}px)` }}>
      <g ref={band} className="fb-band" style={{ opacity: 0 }}>
        <rect x="-0.26" y={BALL} width="0.13" height="1" rx="0.06" />
        <rect x="0.13" y={BALL} width="0.13" height="1" rx="0.06" />
        <circle r="0.32" />
        <circle className="fb-band-hole" r="0.15" />
      </g>
    </g>
  </Flat>
);

export function Ground({ place, pitch, marks, trail, tip }: GroundProps) {
  const id = useId();
  const atBall = { transform: `translate(${pitch.ball.x}px, ${pitch.ball.y}px)` };
  return (
    <Flat place={place}>
      <defs>
        {(['soft', 'hard'] as const).map((name) => (
          <linearGradient key={name} id={`${id}${name}`}>
            <stop className={`fb-${name}-light`} offset="0.05" />
            <stop className={`fb-${name}-base`} offset="0.42" />
            <stop className={`fb-${name}-deep`} offset="1" />
          </linearGradient>
        ))}
      </defs>
      {trail.map(({ x, y }, i) => (
        <circle key={i} className="fb-trail" cx={x} cy={y} r="0.07" />
      ))}
      {tip && (
        <g className="fb-tip">
          {tip.way.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r="0.13" style={{ animationDelay: `${i * 0.09}s` }} />
          ))}
          <g style={atBall}>
            <g style={{ transform: `rotate(${tip.aim.angle}deg)` }}>
              <Arrow length={arrowLength(powerOf(pitch, tip.aim.speed))} />
            </g>
          </g>
        </g>
      )}
      <g ref={marks.dots} className="fb-dots">
        {Array.from({ length: DOTS }, (_, i) => (
          <circle key={i} r="0.1" style={{ opacity: 0 }} />
        ))}
      </g>
      <g style={atBall}>
        <g ref={marks.aim} className="fb-aim" style={{ opacity: 0 }}>
          <g className="fb-arrow-shade">
            <Arrow />
          </g>
          <Arrow fill={`url(#${id}soft)`} />
          <Arrow className="fb-arrow-hard" fill={`url(#${id}hard)`} />
        </g>
      </g>
    </Flat>
  );
}
