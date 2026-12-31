import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { heard, useEnding, useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Guided } from './Guided.tsx';
import type { TraceConfig, TraceRound } from './logic.ts';
import { nameOf } from './name.ts';
import { Paper } from './Paper.tsx';
import { Reward } from './Reward.tsx';
import './trace.css';

/** Milliseconds until the name of the sign is said, when a round begins. */
const HELLO = 450;

export function Stage({ config, round, env, api }: StageProps<TraceConfig, TraceRound>) {
  const { spoken } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  const { alphabet, sign, form, pictureIds } = round;
  const name = { alphabet, sign, form };
  const isWay = alphabet === 'lines';
  const [first, second] = pictureIds.map(env.resource);
  /** A child that has tried in vain is led by the hand. */
  const [isLed, setLed] = useState(false);
  const [isDone, setDone] = useState(false);
  const [isHeard, setHeard] = useState(false);

  const say = () => (isWay ? null : api.say(spoken(nameOf(name))));
  const greet = useEffectEvent(() => void say());
  useEffect(() => {
    if (env.paused || env.reveal || isWay) return;
    const timer = setTimeout(greet, HELLO);
    return () => clearTimeout(timer);
  }, [env.paused, env.reveal, isWay]);

  const finish = async () => {
    setDone(true);
    if (env.reveal) return;
    api.sparkle(ref.current?.querySelector('.tr-sign') ?? null);
    api.mascot('happy', 1800);
    const tell = async () => {
      await say();
      if (first && !isWay) await api.sayResource(first);
      // Whoever has arrived says so: the bee hums. Others hear where they are.
      if (isWay && first && !(await api.playSound(first)) && second) await api.sayResource(second);
    };
    await heard(tell(), env.speed);
    setHeard(true);
  };
  useEnding(isDone, isHeard, env, api);

  const count = (alphabet === 'digits' || alphabet === 'arabic-digits') && sign !== '0' ? Number(sign) : undefined;
  const reward = !isWay && !env.reveal && (first || count) ? <Reward isShown={isDone} picture={first} count={count} /> : undefined;
  const isFree = env.difficulty === 3 && !isWay && !isLed && !env.reveal;
  const shared = { name, stage: size, env, api, reward, onDone: finish };
  return (
    <div className="tr-stage" dir="ltr" data-calm={env.reducedMotion || undefined}>
      <div ref={ref} className="tr-room">
        {size.width > 0 && (isFree
          ? <Paper {...shared} onGiveUp={() => setLed(true)} />
          : <Guided {...shared} level={env.difficulty} traveller={isWay ? first : undefined} goal={isWay ? second : undefined} lookLeft={config.lookLeft} />)}
      </div>
    </div>
  );
}
