import { useEffect, useState } from 'react';
import { Img, RewardArt } from '@zero1/art';
import type { Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';

/** The picture of a reward: a drawing of the app, or one that an administrator uploaded. */
export function RewardPicture({ reward, className }: { reward: Pick<Reward, 'art' | 'image' | 'name'>; className?: string }) {
  const { library } = useApp();
  const { t } = useLocale();
  const { image } = reward;
  const [url, setUrl] = useState(() => (image ? library.fileUrlNow(image) : undefined));
  useEffect(() => {
    if (!image) return setUrl(undefined);
    let gone = false;
    library.fileUrl(image).then(
      (found) => !gone && setUrl(found),
      () => !gone && setUrl(undefined),
    );
    return () => {
      gone = true;
    };
  }, [library, image]);
  if (image && url) return <Img src={url} alt={t(reward.name)} className={className} />;
  return <RewardArt id={reward.art ?? 'badge-first-steps'} title={t(reward.name)} className={className} />;
}
