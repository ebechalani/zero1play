import { useEffect, useRef, useState } from 'react';
import type { Reward } from '@zero1/core';
import { useCelebration } from '@zero1/player';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useActiveProfile, useApp } from '@zero1/runtime';
import { KidDialog, ToyButton } from '@zero1/ui';
import { useSpeak } from '../app/sound.ts';
import { RewardPicture } from './RewardPicture.tsx';
import { rewardText, useOpened } from './rewards.ts';
import './reward-dialog.css';

const K = defineStrings('app.reward', {
  title: { en: 'A present for you!', fr: 'Un cadeau pour toi !', ar: 'وَصَلَتْ هَدِيَّة!' },
  hooray: { en: 'Hooray!', fr: 'Youpi !', ar: 'رَائِع!' },
});

/** So long the second touch of a quick finger still belongs to the present before. */
const QUICK_MS = 500;

/** Shows new rewards, one after the other. */
export function RewardDialog({ rewards, onDone }: { rewards: Reward[]; onDone(): void }) {
  const { audio } = useApp();
  const player = useActiveProfile();
  const { t, spoken } = useLocale();
  const speak = useSpeak();
  const { celebrate } = useCelebration();
  const opened = useOpened();
  const [index, setIndex] = useState(0);
  const reward = rewards[index];
  const shownAt = useRef(0);
  useEffect(() => setIndex(0), [rewards]);
  useEffect(() => {
    if (!reward) return;
    shownAt.current = performance.now();
    audio.sfx('win');
    celebrate();
    // What it is and what it is for, as at the end of a game.
    void speak(`${spoken(reward.name)}. ${spoken(rewardText(reward, player))}`);
    opened(reward.id);
  }, [reward?.id]);
  const next = () => {
    if (index > 0 && performance.now() - shownAt.current < QUICK_MS) return;
    if (index + 1 < rewards.length) setIndex(index + 1);
    else onDone();
  };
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
