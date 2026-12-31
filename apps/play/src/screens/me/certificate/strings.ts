import { defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.certificate', {
  title: { en: 'Certificate', fr: 'Diplôme', ar: 'شَهَادَةُ تَقْدِير' },
  to: { en: 'This certificate goes to', fr: 'Ce diplôme est remis à', ar: 'تُقَدَّمُ هٰذِهِ الشَّهَادَةُ إِلَى' },
  challenge: { en: 'for winning the big challenge:', fr: 'pour avoir réussi le grand défi :', ar: 'لِلنَّجَاحِ فِي التَّحَدِّي الْكَبِير:' },
  games: { en: 'for finishing every game:', fr: 'pour avoir terminé tous les jeux :', ar: 'لِإِكْمَالِ كُلِّ الْأَلْعَاب:' },
  // Zero1 Play is a name in Latin letters, also inside of an Arabic line.
  signed: { en: 'Zero1 Play, {date}', fr: 'Zero1 Play, {date}', ar: '\u2068Zero1 Play\u2069، {date}' },
  // Read aloud when nobody has written a name, and by a voice from the internet, which must not learn it.
  mine: { en: 'This certificate goes to me', fr: 'Ce diplôme est pour moi', ar: 'هٰذِهِ الشَّهَادَةُ لِي' },
  bravo: { en: 'Well done!', fr: 'Bravo !', ar: 'عَمَلٌ رَائِع!' },
  print: { en: 'Print it', fr: 'Imprimer', ar: 'لِنَطْبَعْهَا' },
  keep: { en: 'Save it', fr: 'Garder', ar: 'لِنَحْفَظْهَا' },
  waiting: { en: 'A certificate waits for you here: {world}!', fr: 'Un diplôme t’attend ici : {world} !', ar: 'شَهَادَةٌ تَنْتَظِرُنَا هُنَا: {world}!' },
});
