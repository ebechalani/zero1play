import { useEffect, useState } from 'react';
import type { Reward } from '@zero1/core';
import { useCelebration } from '@zero1/player';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useActiveProfile, useApp } from '@zero1/runtime';
import { KidDialog, ToyButton } from '@zero1/ui';
import { useSpeak } from '../app/sound.ts';
import { RewardPicture } from './RewardPicture.tsx';
import { rewardText } from './rewards.ts';
import './reward-dialog.css';

const K = defineStrings('app.reward', {
  title: { en: 'A present for you!', fr: 'Un cadeau pour toi !', ar: 'وَصَلَتْ هَدِيَّة!' },
  hooray: { en: 'Hooray!', fr: 'Youpi !', ar: 'رَائِع!' },
});

/** Shows new rewards, one after the other. */
export function RewardDialog({ rewards, onDone }: { rewards: Reward[]; onDone(): void }) {
  const { audio } = useApp();
  const player = useActiveProfile();
  const { t } = useLocale();
  const speak = useSpeak();
  const { celebrate } = useCelebration();
  const [index, setIndex] = useState(0);
  const reward = rewards[index];
  useEffect(() => setIndex(0), [rewards]);
  useEffect(() => {
    if (!reward) return;
    audio.sfx('win');
    celebrate();
    void speak(reward.name);
  }, [reward?.id]);
  const next = () => (index + 1 < rewards.length ? setIndex(index + 1) : onDone());
  return (
    <KidDialog
      open={reward !== undefined}
      onClose={next}
      title={t(K.title)}
      actions={
        <ToyButton size="lg" color="leaf" icon="check" onClick={next} data-autofocus>
          {t(K.hooray)}
        </ToyButton>
      }
    >
      {reward && (
        <div className="reward" key={reward.id}>
          <span className="reward-picture">
            <RewardPicture reward={reward} />
          </span>
          <p className="reward-name">{t(reward.name)}</p>
          <p>{t(rewardText(reward, player))}</p>
        </div>
      )}
    </KidDialog>
  );
}
