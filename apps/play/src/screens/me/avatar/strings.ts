import { defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.avatar', {
  face: { en: 'Me', fr: 'Moi', ar: 'أَنَا' },
  wear: { en: 'To wear', fr: 'À porter', ar: 'مَلَابِسِي' },
  nothing: { en: 'Nothing on', fr: 'Rien', ar: 'لَا شَيْء' },
  wardrobe: { en: 'The wardrobe', fr: 'L’armoire', ar: 'اَلْخِزَانَة' },
  notSaved: { en: 'Your look could not be saved', fr: 'Ton look n’a pas pu être enregistré', ar: 'لَمْ نَتَمَكَّنْ مِنْ حِفْظِ الْمَظْهَر' },
});
