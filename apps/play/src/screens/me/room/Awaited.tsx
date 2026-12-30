import { useEffect } from 'react';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { ToyButton } from '@zero1/ui';
import { useGo } from '../../../app/navigation.ts';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { K } from './strings.ts';
import { useHowToEarn, type RewardState } from './useRewards.ts';
import './awaited.css';

/** The soft shape of a present that is on its way. The Zero around it fills up. */
export function AwaitedPicture({ state: { reward, have, need } }: { state: RewardState }) {
  return (
    // All rolls of wallpaper, all badges and all photos have the same shape: of them one sees a pale print.
    <span className="awaited" data-print={reward.type === 'wallpaper' || reward.type === 'badge' || reward.image ? true : undefined} aria-hidden>
      <RewardPicture reward={reward} />
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" pathLength="100" />
        {have > 0 && <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={`${(have / need) * 100} 100`} />}
      </svg>
    </span>
  );
}

/** Tells how a present gets here, how far it is, and leads there. It only speaks when somebody has asked. */
export function HowToGetIt({ state, from, quiet = false }: { state: RewardState; from: string; quiet?: boolean }) {
  const { reward, have, need } = state;
  const { audio } = useApp();
  const { t, n, lang, spoken } = useLocale();
  const go = useGo();
  const { text, spoken: aloud, to } = useHowToEarn(from)(state);
  const sentence = `${spoken(reward.name)}. ${aloud}`;
  useEffect(() => {
    if (!quiet) void audio.say(sentence, lang);
  }, [audio, sentence, lang, quiet]);
  return (
    <div className="how-to" role="status">
      <div>
        <p className="how-to-name">
          {t(reward.name)}
          {need > 1 && <span className="how-far">{t(K.howFar, { have: n(have), need: n(need) })}</span>}
        </p>
        <p>{text}</p>
      </div>
      <ToyButton color="yellow" iconEnd="forward" className="how-to-go" onClick={(event) => void go(to, { origin: event })}>
        {t(K.letsGo)}
      </ToyButton>
    </div>
  );
}
