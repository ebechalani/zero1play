import type { CSSProperties } from 'react';
import { AVATAR_COLORS, AVATAR_IDS, Avatar } from '@zero1/art';
import type { Profile } from '@zero1/core';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { cx } from '@zero1/ui';
import { AVATAR_NAMES, COLOR_NAMES } from './avatar-names.ts';
import './avatar-picker.css';

const K = defineStrings('avatar.pick', {
  face: { en: 'Who are you?', fr: 'Qui es-tu ?', ar: 'مَنْ أَنَا؟' },
  color: { en: 'Your colour', fr: 'Ta couleur', ar: 'لَوْنِي' },
});

export interface AvatarPickerProps {
  value: Profile['avatar'];
  onChange(avatar: Profile['avatar']): void;
  /** Smaller, for a form of a grown-up. */
  small?: boolean;
  className?: string;
}

/** Choose a face and a colour. Arrow keys move inside each group, as in any set of radio buttons. */
export function AvatarPicker({ value, onChange, small = false, className }: AvatarPickerProps) {
  const { t } = useLocale();
  const { audio } = useApp();
  const pick = (change: Partial<Profile['avatar']>) => {
    audio.sfx('pick');
    onChange({ ...value, ...change });
  };
  return (
    <div className={cx('avatar-picker', className)} data-small={small || undefined}>
      <fieldset className="avatar-faces">
        <legend className="sr-only">{t(K.face)}</legend>
        {AVATAR_IDS.map((id) => (
          <label key={id} className="avatar-face">
            <input type="radio" name="avatar-face" checked={value.id === id} onChange={() => pick({ id })} />
            <Avatar id={id} color={value.color} accessory={value.id === id ? value.accessory : null} title={t(AVATAR_NAMES[id])} />
          </label>
        ))}
      </fieldset>
      <fieldset className="avatar-colors">
        <legend className="sr-only">{t(K.color)}</legend>
        {AVATAR_COLORS.map((color) => (
          <label key={color} className="avatar-color" style={{ '--color': color } as CSSProperties}>
            <input type="radio" name="avatar-color" checked={value.color === color} onChange={() => pick({ color })} />
            <span className="sr-only">{t(COLOR_NAMES[color])}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
