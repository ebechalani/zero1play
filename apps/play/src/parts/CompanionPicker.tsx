import type { LocalizedText } from '@zero1/core';
import { CharacterView } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { cx } from '@zero1/ui';
import { useLibraryContent } from './activities.ts';
import './companion-picker.css';

export const COMPANIONS = defineStrings('companion', {
  zero: { en: 'Zero', fr: 'Zéro', ar: 'زِيرُو' },
  one: { en: 'One', fr: 'One', ar: 'وَنْ' },
  zeroSays: { en: 'I am Zero! I love surprises.', fr: 'Moi, c’est Zéro ! J’adore les surprises.', ar: 'أَنَا زِيرُو! أُحِبُّ الْمُفَاجَآت.' },
  oneSays: { en: 'I am One! I never give up.', fr: 'Moi, c’est One ! Je n’abandonne jamais.', ar: 'أَنَا وَنْ! لَا أَسْتَسْلِمُ أَبَدًا.' },
  who: { en: 'Your companion', fr: 'Ton compagnon', ar: 'رَفِيقِي' },
});

/** Zero, One, and every character that an administrator has added to the library. */
export function useCompanions(): { id: string; name: LocalizedText; hello: LocalizedText }[] {
  const library = useLibraryContent();
  const others = library
    .resources()
    .filter((resource) => resource.kind === 'character' && resource.status === 'published' && !['zero', 'one'].includes(resource.id))
    .map((resource) => ({ id: resource.id, name: resource.name, hello: resource.name }));
  return [
    { id: 'zero', name: COMPANIONS.zero, hello: COMPANIONS.zeroSays },
    { id: 'one', name: COMPANIONS.one, hello: COMPANIONS.oneSays },
    ...others,
  ];
}

export interface CompanionPickerProps {
  value: string;
  onChange(id: string): void;
  className?: string;
}

/** Choose who comes along. The chosen one is happy and introduces itself. */
export function CompanionPicker({ value, onChange, className }: CompanionPickerProps) {
  const { t, lang, spoken } = useLocale();
  const { audio } = useApp();
  const companions = useCompanions();
  return (
    <fieldset className={cx('companion-picker', className)}>
      <legend className="sr-only">{t(COMPANIONS.who)}</legend>
      {companions.map(({ id, name, hello }) => (
        <label key={id} className="companion">
          <input
            type="radio"
            name="companion"
            checked={id === value}
            onChange={() => {
              audio.sfx('pick');
              onChange(id);
              void audio.say(spoken(hello), lang);
            }}
          />
          <CharacterView id={id} expression={id === value ? 'happy' : 'idle'} className="companion-figure" />
          <span>{t(name)}</span>
        </label>
      ))}
    </fieldset>
  );
}
