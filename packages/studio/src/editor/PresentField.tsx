import { useState } from 'react';
import { Icon, Img, RewardArt } from '@zero1/art';
import type { Reward } from '@zero1/core';
import { useFileUrl, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, Field } from '@zero1/ui';
import { S } from './strings.ts';

/** Badges and trophies tell what a child has done, and the welcome presents are in every room already. Everything else can be given. */
const isPresent = ({ type, rule, enabled }: Reward) => enabled && rule.kind !== 'welcome' && type !== 'badge' && type !== 'trophy';

export interface PresentFieldProps {
  /** The id of a reward in the catalogue. */
  value: string | null | undefined;
  onChange(rewardId: string | null): void;
  /** Who gets it, and when. */
  help: string;
}

/** Something for the child's own room, for finishing a game or a story the first time. */
export function PresentField({ value, onChange, help }: PresentFieldProps) {
  const { catalog } = useLibrary();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const presents = catalog.rewards.filter(isPresent);
  const current = presents.find(({ id }) => id === value);
  if (presents.length === 0) return null;
  const choose = (rewardId: string | null) => {
    onChange(rewardId);
    setOpen(false);
  };
  return (
    <Field group label={t(S.present)} help={help}>
      <button type="button" className="ed-scenery ed-present" onClick={() => setOpen(true)}>
        <span data-empty={!current || undefined}>{current ? <PresentPicture reward={current} /> : <Icon name="gift" />}</span>
        <strong>{current ? t(current.name) : t(S.choosePresent)}</strong>
        <Icon name="edit" />
      </button>
      {current && (
        <button type="button" className="ed-link" onClick={() => choose(null)}>
          {t(S.noPresent)}
        </button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} size="lg" icon="gift" title={t(S.choosePresent)} description={help} footer={<Button onClick={() => setOpen(false)}>{t(S.done)}</Button>}>
        <ul className="ed-presents">
          {presents.map((reward) => (
            <li key={reward.id}>
              <button type="button" aria-pressed={reward === current} onClick={() => choose(reward.id)}>
                <PresentPicture reward={reward} />
                {t(reward.name)}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </Field>
  );
}

/** A drawing of the app, or a picture that an administrator uploaded. */
export function PresentPicture({ reward }: { reward: Reward }) {
  const { url } = useFileUrl(reward.image);
  return url ? <Img src={url} alt="" /> : <RewardArt id={reward.art ?? 'badge-first-steps'} />;
}
