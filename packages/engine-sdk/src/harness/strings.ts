import { defineStrings } from '@zero1/i18n';

/** The controls around a game while it is being built. */
export const H = defineStrings('harness', {
  controls: { en: 'Workbench controls', fr: 'Commandes de l’atelier', ar: 'أدوات ورشة العمل' },
  hint: { en: 'Hint', fr: 'Indice', ar: 'تلميح' },
  reveal: { en: 'Show answer', fr: 'Montrer la réponse', ar: 'إظهار الحل' },
  next: { en: 'Next round', fr: 'Manche suivante', ar: 'الجولة التالية' },
  restart: { en: 'Start again', fr: 'Recommencer', ar: 'البدء من جديد' },
  level: { en: 'Level {n}', fr: 'Niveau {n}', ar: 'المستوى {n}' },
  tapMode: { en: 'Tap mode', fr: 'Mode toucher', ar: 'وضع اللمس' },
  words: { en: 'Words', fr: 'Mots', ar: 'الكلمات' },
  numerals: { en: 'Arabic digits', fr: 'Chiffres arabes orientaux', ar: 'أرقام عربية' },
  pause: { en: 'Pause', fr: 'Pause', ar: 'إيقاف مؤقت' },
  worksheet: { en: 'Worksheet', fr: 'Fiche', ar: 'ورقة عمل' },
  answers: { en: 'Answers', fr: 'Corrigé', ar: 'الحلول' },
  log: { en: 'Log', fr: 'Journal', ar: 'السجل' },
  empty: { en: 'This configuration has no rounds.', fr: 'Cette configuration ne donne aucune manche.', ar: 'لا توجد جولات في هذا الإعداد.' },
});
