import type { MasteryState } from '@zero1/core';
import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';

/** Seen by parents and teachers. */
export const S = defineStrings('app.report', {
  title: { en: 'Progress', fr: 'Progrès', ar: 'التقدم' },
  guest: { en: 'Guest', fr: 'Sans nom', ar: 'ضيف' },
  gone: { en: 'This child is not on this device', fr: 'Cet enfant n’est pas sur cet appareil', ar: 'هذا الطفل ليس على هذا الجهاز' },
  empty: { en: 'No game played yet', fr: 'Encore aucune partie', ar: 'لم تُلعب أي لعبة بعد' },
  emptyText: { en: 'After the first game, you find here what goes well and what is worth practising.', fr: 'Après la première partie, vous verrez ici ce qui est acquis et ce qui reste à travailler.', ar: 'بعد اللعبة الأولى ستجد هنا ما أُتقن وما يحتاج إلى تدريب.' },
  save: { en: 'Save as a table', fr: 'Enregistrer en tableau', ar: 'حفظ في جدول' },
  print: { en: 'Print', fr: 'Imprimer', ar: 'طباعة' },

  games: { en: 'Games finished', fr: 'Jeux terminés', ar: 'الألعاب المكتملة' },
  stars: { en: 'Stars', fr: 'Étoiles', ar: 'النجوم' },
  time: { en: 'Time played', fr: 'Temps de jeu', ar: 'وقت اللعب' },
  firstTry: { en: 'Right the first time', fr: 'Réussi du premier coup', ar: 'صحيح من المحاولة الأولى' },
  percent: { en: '{n}%', fr: '{n}\u00a0%', ar: '{n}%' },
  hours: { en: '{h} h {m} min', fr: '{h} h {m} min', ar: '{h} س {m} د' },
  minutes: { en: '{m} min', fr: '{m} min', ar: '{m} د' },
  lessThanMinute: { en: 'under 1 min', fr: 'moins de 1 min', ar: 'أقل من دقيقة' },

  week: { en: 'The last seven days', fr: 'Les sept derniers jours', ar: 'آخر سبعة أيام' },
  weekText: { en: 'Minutes played each day', fr: 'Minutes de jeu par jour', ar: 'دقائق اللعب في كل يوم' },
  quietWeek: { en: 'No games in the last seven days.', fr: 'Aucune partie ces sept derniers jours.', ar: 'لا ألعاب في آخر سبعة أيام.' },
  day: { en: '{day}: {time}, {games}', fr: '{day} : {time}, {games}', ar: '{day}: {time}، {games}' },
  noPlay: { en: '{day}: no game', fr: '{day} : aucune partie', ar: '{day}: لا ألعاب' },

  worlds: { en: 'Worlds', fr: 'Mondes', ar: 'العوالم' },
  world: { en: 'World', fr: 'Monde', ar: 'العالم' },
  other: { en: 'Other games', fr: 'Autres jeux', ar: 'ألعاب أخرى' },
  of: { en: '{done} of {count}', fr: '{done} sur {count}', ar: '{done} من {count}' },
  lastPlayed: { en: 'Last played', fr: 'Dernière partie', ar: 'آخر لعبة' },
  never: { en: 'Not yet', fr: 'Pas encore', ar: 'ليس بعد' },

  strong: { en: 'Going well', fr: 'Ce qui va bien', ar: 'ما يسير جيدًا' },
  strongText: { en: 'Good results, more than once', fr: 'De bons résultats, plus d’une fois', ar: 'نتائج جيدة أكثر من مرة' },
  strongEmpty: { en: 'A few more games, and the first strengths show here.', fr: 'Encore quelques parties, et les premiers points forts apparaîtront ici.', ar: 'بعد ألعاب قليلة أخرى تظهر هنا أولى نقاط القوة.' },
  open: { en: 'Worth practising', fr: 'À travailler', ar: 'يحتاج إلى تدريب' },
  openText: { en: 'Started, but not secure yet', fr: 'Commencé, mais pas encore acquis', ar: 'بدأ تعلّمه ولم يُتقن بعد' },
  openEmpty: { en: 'Nothing for now. Everything that was played went well.', fr: 'Rien pour l’instant. Tout ce qui a été joué s’est bien passé.', ar: 'لا شيء الآن. كل ما لُعب سار جيدًا.' },

  missed: { en: 'Pictures to look at again', fr: 'Images à revoir', ar: 'صور تستحق المراجعة' },
  missedText: { en: 'These were often mixed up. They leave the list once they go well.', fr: 'Elles ont souvent été confondues. Elles quittent la liste dès que c’est réussi.', ar: 'كثيرًا ما اختلطت هذه الصور. تغادر القائمة عندما تُتقن.' },
});

export const STATES: Record<Exclude<MasteryState, 'new'>, Phrase> = defineStrings('app.report.state', {
  mastered: { en: 'Secure', fr: 'Acquis', ar: 'متقن' },
  practising: { en: 'Nearly there', fr: 'Presque acquis', ar: 'على وشك الإتقان' },
  learning: { en: 'Learning', fr: 'En cours', ar: 'قيد التعلم' },
});

export const PLAYS = definePlural('app.report.plays', {
  en: { one: '{count} game', other: '{count} games' },
  fr: { one: '{count} partie', other: '{count} parties' },
  ar: { zero: 'لا ألعاب', one: 'لعبة واحدة', two: 'لعبتان', few: '{count} ألعاب', many: '{count} لعبة', other: '{count} لعبة' },
});
export const TIMES = definePlural('app.report.times', {
  en: { one: 'in {count} game', other: 'in {count} games' },
  fr: { one: 'dans {count} partie', other: 'dans {count} parties' },
  ar: { zero: 'في أي لعبة', one: 'في لعبة واحدة', two: 'في لعبتين', few: 'في {count} ألعاب', many: 'في {count} لعبة', other: 'في {count} لعبة' },
});
