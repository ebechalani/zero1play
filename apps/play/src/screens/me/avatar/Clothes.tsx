import { useState } from 'react';
import { Avatar, AVATAR_ACCESSORIES } from '@zero1/art';
import type { Profile, Reward } from '@zero1/core';
import { useLocale, type Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { paths } from '../../../app/paths.ts';
import { RewardPicture } from '../../../parts/RewardPicture.tsx';
import { AwaitedPicture, HowToGetIt } from '../room/Awaited.tsx';
import { K as ROOM } from '../room/strings.ts';
import { useRewards } from '../room/useRewards.ts';
import { K } from './strings.ts';

/** What somebody puts on for a present. Only the drawn ones fit a head. */
const wearOf = ({ type, art, id }: Reward) => (type === 'accessory' ? (AVATAR_ACCESSORIES as readonly string[]).find((name) => name === (art ?? id)) : undefined);

/** Hats, glasses and scarves on a rail. What was won can be worn, the rest is on its way. */
export function Clothes({ avatar, onChange }: { avatar: Profile['avatar']; onChange(accessory: string | null, says: Translatable): void }) {
  const { t, n } = useLocale();
  const { audio } = useApp();
  const wearable = useRewards()
    .filter(({ reward }) => wearOf(reward))
    .sort((a, b) => Number(b.earned) - Number(a.earned) || b.have / b.need - a.have / a.need);
  const [asked, setAsked] = useState<string | null>(null);
  // Before somebody asks, the one that is nearest tells quietly how it gets here.
  const question = wearable.find(({ reward, earned }) => !earned && (asked === null || reward.id === asked));
  const pick = (accessory: string | null, says: Translatable) => {
    audio.sfx('pick');
    setAsked(null);
    onChange(accessory, says);
  };
  return (
    <div className="clothes">
      <ul className="clothes-rail">
        <li>
          <button type="button" className="cloth" aria-label={t(K.nothing)} aria-pressed={avatar.accessory === null} onClick={() => pick(null, K.nothing)}>
            <Avatar id={avatar.id} color={avatar.color} />
          </button>
        </li>
        {wearable.map((state) => {
          const { reward, earned, have, need } = state;
          const wear = wearOf(reward)!;
          return (
            <li key={reward.id}>
              {earned ? (
                <button type="button" className="cloth" aria-label={t(reward.name)} aria-pressed={avatar.accessory === wear} onClick={() => pick(wear, reward.name)}>
                  <RewardPicture reward={reward} />
                </button>
              ) : (
                <button
                  type="button"
                  className="cloth cloth-awaited"
                  aria-label={t(ROOM.notYet, { thing: t(reward.name), have: n(have), need: n(need) })}
                  aria-expanded={question === state}
                  onClick={() => {
                    audio.sfx('hint');
                    setAsked(asked === reward.id ? null : reward.id);
                  }}
                >
                  <AwaitedPicture state={state} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {question && <HowToGetIt state={question} from={paths.avatar} quiet={asked === null} />}
    </div>
  );
}
