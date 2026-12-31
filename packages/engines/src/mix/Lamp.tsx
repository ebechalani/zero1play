import type { CSSProperties } from 'react';
import { FitText, usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { Advice } from './advice.ts';
import { toCss } from './color.ts';
import { placed, type LightPlan } from './layout.ts';
import { Sign } from './Signs.tsx';
import { addLights, LAMPS } from './spots.ts';
import { COLORS, S } from './strings.ts';

interface LampProps {
  index: number;
  plan: LightPlan;
  step: number;
  steps: number;
  /** The right step, when a hint shows it. */
  mark: number | null;
  way?: Advice['way'];
  invites: boolean;
  isActive: boolean;
  set(step: number): void;
}

/** A dot for every step of brightness, in a row on the foot. */
const dotAt = (i: number, steps: number) => ({ cx: 60 + (i - (steps - 1) / 2) * 16.5, cy: 106 });

/** A spotlight that shines upwards. Touching it makes it brighter; with one step more than the last one it is off again. */
export function Lamp({ index, plan, step, steps, mark, way, invites, isActive, set }: LampProps) {
  const { t, n, listOf } = useLocale();
  const lamp = LAMPS[index];
  const name = t(COLORS[lamp]);
  const color = toCss(addLights(LAMPS.map((_, i) => (i === index ? 1 : 0)), 1));
  const up = usePress<HTMLButtonElement>(() => set(step === steps ? 0 : step + 1));
  const plus = usePress<HTMLButtonElement>(() => set(step + 1));
  const minus = usePress<HTMLButtonElement>(() => set(step - 1));
  const button = (kind: 'brighter' | 'dimmer', press: typeof plus) => (
    <button
      type="button"
      className="mix-step"
      style={{ width: plan.button, height: plan.button }}
      aria-label={t(S[kind], { color: name })}
      aria-disabled={!isActive || step === (kind === 'brighter' ? steps : 0)}
      data-calls={way === (kind === 'brighter' ? 'more' : 'less') || undefined}
      data-step={kind}
      {...press}
    >
      <svg viewBox="0 0 40 40" aria-hidden><path d={kind === 'brighter' ? 'M20 9V31M9 20H31' : 'M9 20H31'} /></svg>
    </button>
  );
  return (
    <span className="mix-lamp-place" data-beside={plan.isBeside || undefined} style={{ ...placed(plan.lamps[index]), color }}>
      <button
        type="button"
        className="mix-lamp"
        data-lamp={lamp}
        style={{ width: plan.lamp, height: plan.lamp, '--label': `${plan.lamp * 0.18}px` } as CSSProperties}
        aria-label={listOf([t(S.lamp, { color: name }), ...(steps > 1 ? [n(step)] : [])])}
        aria-pressed={steps === 1 ? step > 0 : undefined}
        aria-disabled={!isActive}
        data-on={step > 0 || undefined}
        data-invites={invites || (steps === 1 && way !== undefined) || undefined}
        data-wanted={(steps === 1 && mark === 1) || undefined}
        {...up}
      >
        <svg viewBox="0 0 120 120" aria-hidden>
          <ellipse cx="62" cy="114" rx="50" ry="5" fill="#0B1030" opacity="0.35" />
          {/* The fork that holds it. */}
          <path d="M17 58V76Q17 98 40 98H80Q103 98 103 76V58" fill="none" stroke="#39488A" strokeWidth="8" strokeLinecap="round" />
          <path d="M16 57V75Q16 96 39 96" fill="none" stroke="#8593C4" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="60" cy="24" rx="46" ry="26" fill={color} opacity={(0.45 * step) / steps} />
          {/* Two flaps behind the glass. */}
          <path d="M27 31L10 8Q8 4 13 4L34 10Z" fill="#56639A" />
          <path d="M93 31L110 8Q112 4 107 4L86 10Z" fill="#39488A" />
          <path d="M30 33C30 14 44 7 60 7S90 14 90 33Z" fill="#27336B" />
          <path d="M30 33C30 14 44 7 60 7S90 14 90 33Z" fill={color} opacity={step === 0 ? 0.35 : 0.6 + (0.4 * step) / steps} />
          <ellipse cx="60" cy="25" rx="19" ry="12" fill="#fff" opacity={(0.92 * step) / steps} />
          <path d="M39 27Q41 16 51 13" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity="0.8" />
          <path d="M25 40H95L90 66C87 84 76 93 60 93S33 84 30 66Z" fill="#7484BE" />
          <path d="M25 40H95L90 66C87 84 76 93 60 93S33 84 30 66Z" fill="url(#mix-lamp-round)" />
          <circle cx="18" cy="60" r="7" fill="#C9D4F2" /><circle cx="102" cy="60" r="7" fill="#8593C4" />
          <rect x="21" y="30" width="78" height="15" rx="7.500" fill="#241a5e" opacity="0.4" transform="translate(1 2)" />
          <rect x="21" y="30" width="78" height="14" rx="7" fill={color} />
          <rect x="21" y="30" width="78" height="14" rx="7" fill="url(#mix-lamp-round)" />
          <rect x="28" y="32.500" width="26" height="4" rx="2" fill="#fff" opacity="0.8" />
          <rect x="13" y="96" width="94" height="19" rx="9.500" fill="#39488A" />
          <rect x="13" y="95" width="92" height="17" rx="8.500" fill="#A9B8E6" />
          {steps > 1 && Array.from({ length: steps }, (_, i) => {
            const at = dotAt(i, steps);
            return (
              <g key={i}>
                {mark !== null && i === mark - 1 && <circle {...at} r="10.500" fill="#FBBF24" stroke="#fff" strokeWidth="2" />}
                <circle {...at} r="6.600" fill="#27336B" />
                <circle {...at} r="5" fill={i < step ? '#FFF3B0' : '#5665A6'} />
              </g>
            );
          })}
          {mark === 0 && <path d="M44 10L76 34M76 10L44 34" stroke="#fff" strokeWidth="11" strokeLinecap="round" />}
          {mark === 0 && <path d="M44 10L76 34M76 10L44 34" stroke="#FF6B6B" strokeWidth="6.500" strokeLinecap="round" />}
        </svg>
        <span className="mix-label"><Sign of={lamp} /><FitText>{name}</FitText></span>
      </button>
      {plan.button > 0 && <span className="mix-steps" style={plan.isBeside ? { width: plan.lamp + 2 * plan.button + 8 } : undefined}>{button('dimmer', minus)}{button('brighter', plus)}</span>}
    </span>
  );
}

export const LampShades = () => (
  <svg width="0" height="0" className="absolute" aria-hidden>
    <linearGradient id="mix-lamp-round" x1="0" x2="1">
      <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
      <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.55" stopColor="#241a5e" stopOpacity="0" />
      <stop offset="1" stopColor="#241a5e" stopOpacity="0.45" />
    </linearGradient>
  </svg>
);
