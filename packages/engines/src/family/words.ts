// Every kinship in three languages: mine, hers, his, and that of somebody with a name.
import type { LocalizedText } from '@zero1/core';
import { defineStrings } from '@zero1/i18n';
import type { Kin } from './kin.ts';

/** English; French with its article; Arabic: mine, hers, his, and in front of a name. */
type Entry = readonly [en: string, fr: string, un: 'le' | 'la' | 'l’', isMasculine: boolean, ar: readonly [my: string, her: string, his: string, of: string]];

/** The brothers and sisters of parents, as they stand behind another word: the son of my uncle. */
const BEHIND = {
  mm: ['عَمِّي', 'عَمِّهَا', 'عَمِّهِ', 'عَمِّ {name}'],
  mf: ['عَمَّتِي', 'عَمَّتِهَا', 'عَمَّتِهِ', 'عَمَّةِ {name}'],
  fm: ['خَالِي', 'خَالِهَا', 'خَالِهِ', 'خَالِ {name}'],
  ff: ['خَالَتِي', 'خَالَتِهَا', 'خَالَتِهِ', 'خَالَةِ {name}'],
  // "The son of my brother Karim" and "the son of Karim's brother" would be the same words, so here it is another one.
  m: ['أَخِي', 'أَخِيهَا', 'أَخِيهِ', 'شَقِيقِ {name}'],
  f: ['أُخْتِي', 'أُخْتِهَا', 'أُخْتِهِ', 'أُخْتِ {name}'],
} as const;
const with_ = (word: string, behind: keyof typeof BEHIND) => BEHIND[behind].map((form) => `${word} ${form}`) as unknown as Entry[4];
const [SON, GIRL, WIFE, HUSBAND] = ['اِبْنُ', 'بِنْتُ', 'زَوْجَةُ', 'زَوْجُ'] as const;

const KIN: Record<Kin, Entry> = {
  mother: ['mother', 'mère', 'la', false, ['أُمِّي', 'أُمُّهَا', 'أُمُّهُ', 'وَالِدَةُ {name}']],
  father: ['father', 'père', 'le', true, ['أَبِي', 'أَبُوهَا', 'أَبُوهُ', 'وَالِدُ {name}']],
  stepmother: ['stepmother', 'belle-mère', 'la', false, ['زَوْجَةُ أَبِي', 'زَوْجَةُ أَبِيهَا', 'زَوْجَةُ أَبِيهِ', 'زَوْجَةُ وَالِدِ {name}']],
  stepfather: ['stepfather', 'beau-père', 'le', true, ['زَوْجُ أُمِّي', 'زَوْجُ أُمِّهَا', 'زَوْجُ أُمِّهِ', 'زَوْجُ وَالِدَةِ {name}']],
  daughter: ['daughter', 'fille', 'la', false, ['بِنْتِي', 'بِنْتُهَا', 'بِنْتُهُ', 'بِنْتُ {name}']],
  son: ['son', 'fils', 'le', true, ['اِبْنِي', 'اِبْنُهَا', 'اِبْنُهُ', 'اِبْنُ {name}']],
  wife: ['wife', 'femme', 'la', false, ['زَوْجَتِي', 'زَوْجَتُهَا', 'زَوْجَتُهُ', 'زَوْجَةُ {name}']],
  husband: ['husband', 'mari', 'le', true, ['زَوْجِي', 'زَوْجُهَا', 'زَوْجُهُ', 'زَوْجُ {name}']],
  sister: ['sister', 'sœur', 'la', false, ['أُخْتِي', 'أُخْتُهَا', 'أُخْتُهُ', 'أُخْتُ {name}']],
  brother: ['brother', 'frère', 'le', true, ['أَخِي', 'أَخُوهَا', 'أَخُوهُ', 'أَخُو {name}']],
  'half-sister-f': ['half-sister', 'demi-sœur', 'la', false, ['أُخْتِي مِنْ أُمِّي', 'أُخْتُهَا مِنْ أُمِّهَا', 'أُخْتُهُ مِنْ أُمِّهِ', 'أُخْتُ {name} مِنَ الْأُمّ']],
  'half-sister-m': ['half-sister', 'demi-sœur', 'la', false, ['أُخْتِي مِنْ أَبِي', 'أُخْتُهَا مِنْ أَبِيهَا', 'أُخْتُهُ مِنْ أَبِيهِ', 'أُخْتُ {name} مِنَ الْأَب']],
  'half-brother-f': ['half-brother', 'demi-frère', 'le', true, ['أَخِي مِنْ أُمِّي', 'أَخُوهَا مِنْ أُمِّهَا', 'أَخُوهُ مِنْ أُمِّهِ', 'أَخُو {name} مِنَ الْأُمّ']],
  'half-brother-m': ['half-brother', 'demi-frère', 'le', true, ['أَخِي مِنْ أَبِي', 'أَخُوهَا مِنْ أَبِيهَا', 'أَخُوهُ مِنْ أَبِيهِ', 'أَخُو {name} مِنَ الْأَب']],
  grandmother: ['grandmother', 'grand-mère', 'la', false, ['جَدَّتِي', 'جَدَّتُهَا', 'جَدَّتُهُ', 'جَدَّةُ {name}']],
  grandfather: ['grandfather', 'grand-père', 'le', true, ['جَدِّي', 'جَدُّهَا', 'جَدُّهُ', 'جَدُّ {name}']],
  granddaughter: ['granddaughter', 'petite-fille', 'la', false, ['حَفِيدَتِي', 'حَفِيدَتُهَا', 'حَفِيدَتُهُ', 'حَفِيدَةُ {name}']],
  grandson: ['grandson', 'petit-fils', 'le', true, ['حَفِيدِي', 'حَفِيدُهَا', 'حَفِيدُهُ', 'حَفِيدُ {name}']],
  'great-grandmother': ['great-grandmother', 'arrière-grand-mère', 'l’', false, ['جَدَّتِي الْكُبْرَى', 'جَدَّتُهَا الْكُبْرَى', 'جَدَّتُهُ الْكُبْرَى', 'الْجَدَّةُ الْكُبْرَى لِ{name}']],
  'great-grandfather': ['great-grandfather', 'arrière-grand-père', 'l’', true, ['جَدِّي الْأَكْبَر', 'جَدُّهَا الْأَكْبَر', 'جَدُّهُ الْأَكْبَر', 'الْجَدُّ الْأَكْبَرُ لِ{name}']],
  'aunt-m': ['aunt', 'tante', 'la', false, ['عَمَّتِي', 'عَمَّتُهَا', 'عَمَّتُهُ', 'عَمَّةُ {name}']],
  'aunt-f': ['aunt', 'tante', 'la', false, ['خَالَتِي', 'خَالَتُهَا', 'خَالَتُهُ', 'خَالَةُ {name}']],
  'uncle-m': ['uncle', 'oncle', 'l’', true, ['عَمِّي', 'عَمُّهَا', 'عَمُّهُ', 'عَمُّ {name}']],
  'uncle-f': ['uncle', 'oncle', 'l’', true, ['خَالِي', 'خَالُهَا', 'خَالُهُ', 'خَالُ {name}']],
  'uncles-wife-m': ['aunt', 'tante', 'la', false, with_(WIFE, 'mm')],
  'uncles-wife-f': ['aunt', 'tante', 'la', false, with_(WIFE, 'fm')],
  'aunts-husband-m': ['uncle', 'oncle', 'l’', true, with_(HUSBAND, 'mf')],
  'aunts-husband-f': ['uncle', 'oncle', 'l’', true, with_(HUSBAND, 'ff')],
  'cousin-f-mm': ['cousin', 'cousine', 'la', false, with_(GIRL, 'mm')],
  'cousin-f-mf': ['cousin', 'cousine', 'la', false, with_(GIRL, 'mf')],
  'cousin-f-fm': ['cousin', 'cousine', 'la', false, with_(GIRL, 'fm')],
  'cousin-f-ff': ['cousin', 'cousine', 'la', false, with_(GIRL, 'ff')],
  'cousin-m-mm': ['cousin', 'cousin', 'le', true, with_(SON, 'mm')],
  'cousin-m-mf': ['cousin', 'cousin', 'le', true, with_(SON, 'mf')],
  'cousin-m-fm': ['cousin', 'cousin', 'le', true, with_(SON, 'fm')],
  'cousin-m-ff': ['cousin', 'cousin', 'le', true, with_(SON, 'ff')],
  'niece-m': ['niece', 'nièce', 'la', false, with_(GIRL, 'm')],
  'niece-f': ['niece', 'nièce', 'la', false, with_(GIRL, 'f')],
  'nephew-m': ['nephew', 'neveu', 'le', true, with_(SON, 'm')],
  'nephew-f': ['nephew', 'neveu', 'le', true, with_(SON, 'f')],
};

export type Owner = 'my' | 'her' | 'his' | 'of';
const OWNERS: Record<Owner, (entry: Entry) => LocalizedText & Record<'en' | 'fr' | 'ar', string>> = {
  my: ([en, fr, un, isMasculine, ar]) => ({ en: `my ${en}`, fr: `${isMasculine || un === 'l’' ? 'mon' : 'ma'} ${fr}`, ar: ar[0] }),
  her: ([en, fr, un, isMasculine, ar]) => ({ en: `her ${en}`, fr: `${isMasculine || un === 'l’' ? 'son' : 'sa'} ${fr}`, ar: ar[1] }),
  his: ([en, fr, un, isMasculine, ar]) => ({ en: `his ${en}`, fr: `${isMasculine || un === 'l’' ? 'son' : 'sa'} ${fr}`, ar: ar[2] }),
  // No name of ours begins with a vowel, so French always says "de".
  of: ([en, fr, un, , ar]) => ({ en: `{name}’s ${en}`, fr: `${un}${un === 'l’' ? '' : ' '}${fr} de {name}`, ar: ar[3] }),
};
const formsOf = (owner: Owner) =>
  defineStrings(`family.${owner}`, Object.fromEntries(Object.entries(KIN).map(([kin, entry]) => [kin, OWNERS[owner](entry)])) as Record<Kin, Record<'en' | 'fr' | 'ar', string>>);

/** `WORDS.my['aunt-f']` is "my aunt", "ma tante", "خَالَتِي". The form `of` needs a `{name}`. */
export const WORDS: Record<Owner, ReturnType<typeof formsOf>> = { my: formsOf('my'), her: formsOf('her'), his: formsOf('his'), of: formsOf('of') };
