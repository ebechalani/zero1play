import { defineStrings } from '@zero1/i18n';

export const S = defineStrings('flight', {
  sky: { en: 'The sky. We steer with the arrow keys.', fr: 'Le ciel. On pilote avec les flèches.', ar: 'السَّمَاء. نَقُودُ بِمَفَاتِيحِ الْأَسْهُم.' },
  string: { en: 'On the string: {signs}', fr: 'Sur la guirlande : {signs}', ar: 'عَلَى الْحَبْل: {signs}' },
  open: { en: '?', fr: '?', ar: '؟' },
  now: { en: 'Now we look for {sign}.', fr: 'Maintenant, on cherche {sign}.', ar: 'نَبْحَثُ الْآنَ عَنْ {sign}.' },
  found: { en: '{sign}. What comes next?', fr: '{sign}. Et après ?', ar: '{sign}. وَمَاذَا بَعْد؟' },
  /** An empty cloud that the plane has already flown into. */
  puffed: { en: '{sign}, not yet', fr: '{sign}, pas encore', ar: '{sign}، لَيْسَ الْآن' },
});
