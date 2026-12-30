import { defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.trophies', {
  cabinet: { en: 'The trophy cabinet', fr: 'La vitrine à trophées', ar: 'خِزَانَةُ الْجَوَائِز' },
  cups: { en: 'Cups', fr: 'Les coupes', ar: 'اَلْكُؤُوس' },
  badges: { en: 'Badges', fr: 'Les badges', ar: 'اَلْأَوْسِمَة' },
  won: { en: 'Won: {have} of {need}', fr: 'Gagnés : {have} sur {need}', ar: 'لَدَيْنَا {have} مِنْ {need}' },
  since: { en: 'Yours since {date}', fr: 'À toi depuis le {date}', ar: 'مَعَنَا مُنْذُ {date}' },
  soon: { en: 'Soon there will be something to win here.', fr: 'Bientôt, il y aura des trophées à gagner ici.', ar: 'قَرِيبًا سَنَجِدُ هُنَا جَوَائِزَ نَرْبَحُهَا.' },
});
