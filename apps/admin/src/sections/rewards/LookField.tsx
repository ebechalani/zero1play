import { useId, useState, type ReactNode } from 'react';
import { Icon, RewardArt } from '@zero1/art';
import { REWARD_TYPES, type FileRef, type Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { PresentPicture } from '@zero1/studio/editor/PresentField.tsx';
import { Button, Field, FileDrop, SelectField } from '@zero1/ui';
import { useTakeFile } from '../library/thing/useTakeFile.ts';
import { canBeOwn, changeType, drawingsFor, twinOf } from './drawings.ts';
import { OWN_HELP, S, TYPE } from './strings.ts';

const PICTURES = ['image/png', 'image/webp', 'image/svg+xml', 'image/jpeg'];

interface LookFieldProps {
  reward: Reward;
  /** All rewards, to tell which drawings are taken. */
  all: readonly Reward[];
  onChange(look: Partial<Pick<Reward, 'type' | 'art' | 'image'>>): void;
}

/** What a reward is, and its picture: a drawing of the app that fits, or a picture from somebody's own files. */
export function LookField({ reward, all, onChange }: LookFieldProps) {
  const { t, n } = useLocale();
  const group = useId();
  const take = useTakeFile();
  const [isBusy, setIsBusy] = useState(false);
  /** Stays within reach while somebody tries the drawings. */
  const [kept, setKept] = useState<FileRef | null>(null);
  const { type, art, image } = reward;
  const own = canBeOwn(type) ? (image ?? kept) : null;
  const twin = twinOf(reward, all);
  const add = async (file: File) => {
    setIsBusy(true);
    const added = await take(file, 'image', () => void add(file));
    setIsBusy(false);
    if (!added) return;
    setKept(added);
    onChange({ image: added });
  };
  const choice = (label: string, isChosen: boolean, picture: ReactNode, choose: () => void) => (
    <label key={label} title={label}>
      <input type="radio" name={group} aria-label={label} checked={isChosen} onChange={choose} />
      {picture}
    </label>
  );
  return (
    <>
      <SelectField label={t(S.whatIsIt)} value={type} onChange={(next) => onChange(changeType(reward, next, all.filter(({ id }) => id !== reward.id)))} options={REWARD_TYPES.map((one) => ({ value: one, label: t(TYPE[one]) }))} />
      <Field group label={t(S.picture)}>
        <div className="reward-pictures">
          {own && choice(t(S.ownPicture), image !== null, <PresentPicture reward={{ ...reward, image: own }} />, () => onChange({ image: own }))}
          {drawingsFor(type).map((drawing, index) => {
            const name = t(all.find((one) => one.id !== reward.id && !one.image && one.art === drawing)?.name);
            return choice(t(name ? S.drawingOf : S.drawing, { n: n(index + 1), name }), !image && art === drawing, <RewardArt id={drawing} />, () => {
              setKept(own);
              onChange({ art: drawing, image: null });
            });
          })}
        </div>
      </Field>
      {twin && (
        <p className="reward-note">
          <Icon name="info" />
          {t(S.sameLook, { name: t(twin.name) || twin.id })}
        </p>
      )}
      {canBeOwn(type) &&
        (own ? (
          <Button
            size="sm"
            icon="trash"
            onClick={() => {
              setKept(null);
              onChange({ image: null });
            }}
          >
            {t(S.ownRemove)}
          </Button>
        ) : (
          <FileDrop label={t(S.ownAdd)} accept={PICTURES} icon="image" busy={isBusy} onFiles={([file]) => void add(file)} help={t(OWN_HELP[type])} />
        ))}
      {(image || !canBeOwn(type)) && <p className="quiet">{t(OWN_HELP[type])}</p>}
    </>
  );
}
