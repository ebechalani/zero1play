import { useState } from 'react';
import { LANG_INFO, LANGS, type Lang, type Profile } from '@zero1/core';
import { LEVEL_NAMES, LEVELS, useLocale, YEARS } from '@zero1/i18n';
import { useApp, type NewProfile } from '@zero1/runtime';
import { Button, Dialog, Segmented, SelectField, TextField, useToast } from '@zero1/ui';
import { AvatarPicker } from '../../parts/AvatarPicker.tsx';
import { randomAvatar } from '../../parts/players.ts';
import { S } from './strings.ts';

const AGES = Array.from({ length: 10 }, (_, index) => String(index + 3));

export interface ChildDialogProps {
  open: boolean;
  onClose(): void;
  /** Null for a new child. */
  child: Profile | null;
}

/** Name, age, portrait, language and level of a child. Give it a `key` per child, so that it starts afresh. */
export function ChildDialog({ open, onClose, child }: ChildDialogProps) {
  const app = useApp();
  const { t, tn } = useLocale();
  const toast = useToast();
  const [name, setName] = useState(child?.name ?? '');
  const [age, setAge] = useState(String(child?.age ?? ''));
  const [avatar, setAvatar] = useState<Profile['avatar']>(() => child?.avatar ?? randomAvatar());
  const [lang, setLang] = useState<Lang | 'same'>(child?.lang ?? 'same');
  const [level, setLevel] = useState(String(child?.level ?? 'auto'));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const missing = name.trim() === '';

  const save = async () => {
    setTried(true);
    if (missing || busy) return;
    setBusy(true);
    const input = { name: name.trim(), avatar, age: age ? Number(age) : null, lang: lang === 'same' ? null : lang } satisfies NewProfile;
    const chosen = level === 'auto' ? 'auto' : (Number(level) as Exclude<Profile['level'], 'auto'>);
    try {
      const { id } = child ?? (await app.profiles.create(input));
      // A guest with a name stays: this is how the stars of a first visit are kept.
      await app.profiles.update(id, { ...input, level: chosen, guest: false });
      onClose();
    } catch (error) {
      console.error('The profile could not be saved.', error);
      toast.error(t(S.failed));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onSubmit={() => void save()}
      icon="profile"
      title={child?.name ? t(S.editChild, { name: child.name }) : t(S.addChild)}
      description={t(S.childrenText)}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit" loading={busy}>
            {t(S.save)}
          </Button>
        </>
      }
    >
      <div className="child-form">
        <TextField label={t(S.name)} value={name} onChange={setName} maxLength={24} autoComplete="off" error={tried && missing ? t(S.nameNeeded) : undefined} data-autofocus />
        <SelectField label={t(S.age)} value={age} onChange={setAge} options={[{ value: '', label: t(S.noAge) }, ...AGES.map((value) => ({ value, label: tn(YEARS, Number(value)) }))]} />
        <div className="child-form-wide">
          <p className="child-form-label">{t(S.portrait)}</p>
          <AvatarPicker small value={avatar} onChange={setAvatar} />
        </div>
        <Segmented
          className="child-form-wide"
          label={t(S.level)}
          help={t(S.levelHelp)}
          value={level}
          onChange={setLevel}
          options={[{ value: 'auto', label: t(S.auto) }, ...LEVELS.map((value) => ({ value: String(value), label: t(LEVEL_NAMES[value]) }))]}
        />
        <SelectField
          label={t(S.playLang)}
          value={lang}
          onChange={setLang}
          options={[{ value: 'same' as const, label: t(S.sameLang) }, ...LANGS.map((value) => ({ value, label: LANG_INFO[value].nativeName }))]}
        />
      </div>
    </Dialog>
  );
}
