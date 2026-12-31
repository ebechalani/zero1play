import { useMemo, useRef, type CSSProperties } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useFirstFocus, WATCH_KEYS } from '../counting/counting.ts';
import { Bubble } from './Bubble.tsx';
import { toCss } from './color.ts';
import { Friend } from './Friend.tsx';
import { Lamp, LampShades } from './Lamp.tsx';
import { placed, planLightStage } from './layout.ts';
import type { MixConfig } from './logic.ts';
import { nameOf } from './names.ts';
import type { LightRound } from './rounds.ts';
import { addLights, LAMPS } from './spots.ts';
import { COLORS, S } from './strings.ts';
import { Beams, Cloth, House } from './Theatre.tsx';
import { useLights } from './useLights.ts';

/** A little theatre. The chameleon stands where the three lamps meet. */
export function Light({ round, roundIndex, env, api }: StageProps<MixConfig, LightRound>) {
  const { t } = useLocale();
  const { steps, wanted } = round;
  const stage = useRef<HTMLDivElement>(null);
  const { width, height } = useStageSize(stage);
  const plan = useMemo(() => (width > 0 ? planLightStage({ width, height, scale: env.scale, hasButtons: steps > 1 }) : null), [width, height, env.scale, steps]);
  const { lights, set, isActive, verdict, advice, marks } = useLights({ round, env, api, friend: () => stage.current!.querySelector('.mix-friend') });
  useFirstFocus(stage, plan !== null, '[data-lamp]');
  if (!plan) return <div ref={stage} className="mix-stage" />;

  const color = addLights(lights, steps);
  const isDark = lights.every((step) => step === 0);
  const goal = nameOf(addLights(wanted, steps));
  const invites = env.difficulty === 1 && roundIndex === 0 && isDark && isActive && !advice;
  return (
    <div ref={stage} className="mix-stage" data-medium="light" style={{ '--z1-speed': env.speed } as CSSProperties} {...WATCH_KEYS}>
      <LampShades />
      <p className="sr-only">{t(S.goal, { color: t(COLORS[goal]) })}</p>
      <div className="mix-theatre" dir="ltr">
        <Cloth plan={plan} lights={lights} steps={steps} isCalm={env.reducedMotion} speed={env.speed} />
        <House plan={plan} width={width} height={height} />
        <Beams plan={plan} lights={lights} steps={steps} width={width} height={height} />
        <span className="mix-place" style={{ ...placed(plan.friend), '--tall': `${plan.friend.height}px` } as CSSProperties}>
          <Friend on="ball" wanted={toCss(addLights(wanted, steps))} name={t(COLORS[goal])} skin={toCss(color)} mood={verdict.mood} />
        </span>
        {LAMPS.map((lamp, i) => (
          <Lamp
            key={lamp}
            index={i}
            plan={plan}
            step={lights[i]}
            steps={steps}
            mark={marks?.[i] ?? null}
            way={advice?.index === i ? advice.way : undefined}
            invites={invites}
            isActive={isActive}
            set={(step) => set(i, step)}
          />
        ))}
      </div>
      <Bubble box={plan.bubble} color={isDark ? null : color} text={verdict.text} />
    </div>
  );
}
