import { definePlural, defineStrings } from '@zero1/i18n';

export const K = defineStrings('app.worlds', {
  where: { en: 'Where shall we go?', fr: 'Où allons-nous ?', ar: 'إِلَى أَيْنَ نَذْهَب؟' },
  allGames: { en: 'All the games', fr: 'Tous les jeux', ar: 'كُلُّ الْأَلْعَاب' },
  asleep: { en: 'This island is still asleep. Come back soon!', fr: 'Cette île dort encore. Reviens bientôt !', ar: 'هٰذِهِ الْجَزِيرَةُ مَا زَالَتْ نَائِمَة. نَلْتَقِي قَرِيبًا!' },
  helpWanted: { en: 'A story: {title}', fr: 'Une histoire : {title}', ar: 'قِصَّة: {title}' },
  progress: { en: '{name}, {done} of {count} games done', fr: '{name}, jeux terminés : {done} sur {count}', ar: '{name}، أَنْهَيْنَا {done} مِنْ {count}' },
  explored: { en: 'You explored everything here!', fr: 'Tu as tout exploré ici !', ar: 'اِكْتَشَفْنَا كُلَّ شَيْءٍ هُنَا!' },
  glowing: { en: 'First, play the one that glows!', fr: 'Joue d’abord au jeu qui brille !', ar: 'لِنَلْعَبْ أَوَّلًا اللُّعْبَةَ الْمُضِيئَة!' },
  game: { en: 'Game {n}: {title}', fr: 'Jeu {n} : {title}', ar: 'اَللُّعْبَةُ {n}: {title}' },
  challenge: { en: 'The big challenge: {title}', fr: 'Le grand défi : {title}', ar: 'لُعْبَةُ التَّحَدِّي الْكَبِير: {title}' },
  done: { en: 'done', fr: 'terminé', ar: 'أَنْهَيْنَاهَا' },
  locked: { en: 'still closed', fr: 'encore fermé', ar: 'مَا زَالَتْ مُغْلَقَة' },
  previousPart: { en: 'Back along the path', fr: 'Reculer sur le chemin', ar: 'اَلْجُزْءُ السَّابِقُ مِنَ الطَّرِيق' },
  nextPart: { en: 'Further along the path', fr: 'Avancer sur le chemin', ar: 'اَلْجُزْءُ التَّالِي مِنَ الطَّرِيق' },
  discovery: { en: 'A hidden discovery', fr: 'Une découverte cachée', ar: 'اِكْتِشَافٌ مَخْفِيّ' },
  discoveries: { en: 'Discoveries: {done} of {count}', fr: 'Découvertes : {done} sur {count}', ar: 'اَلِاكْتِشَافَات: {done} مِنْ {count}' },

  classroomEmpty: { en: 'Your teacher’s games will live here', fr: 'Les jeux de ta classe seront ici', ar: 'هُنَا سَتَظْهَرُ أَلْعَابُ صَفِّنَا' },
});

/** Seen by grown-ups. */
export const S = defineStrings('app.browse', {
  classroomText: {
    en: 'Teachers and parents make games under Create. Every finished one appears here.',
    fr: 'Les enseignants et les parents créent des jeux avec « Créer ». Chaque jeu terminé apparaît ici.',
    ar: 'يصنع المعلمون والأهل ألعابًا في «إنشاء». كل لعبة جاهزة تظهر هنا.',
  },
  create: { en: 'Make a game', fr: 'Créer un jeu', ar: 'اصنع لعبة' },

  title: { en: 'All the games', fr: 'Tous les jeux', ar: 'كل الألعاب' },
  search: { en: 'Search for a game or a picture', fr: 'Chercher un jeu ou une image', ar: 'ابحث عن لعبة أو صورة' },
  world: { en: 'World', fr: 'Monde', ar: 'العالم' },
  allWorlds: { en: 'All worlds', fr: 'Tous les mondes', ar: 'كل العوالم' },
  age: { en: 'Age', fr: 'Âge', ar: 'العمر' },
  allAges: { en: 'All ages', fr: 'Tous les âges', ar: 'كل الأعمار' },
  kind: { en: 'Kind of game', fr: 'Type de jeu', ar: 'نوع اللعبة' },
  allKinds: { en: 'All kinds', fr: 'Tous les types', ar: 'كل الأنواع' },
  stories: { en: 'Stories', fr: 'Histoires', ar: 'القصص' },
  lessons: { en: 'Lessons', fr: 'Leçons', ar: 'الدروس' },
  noneTitle: { en: 'No game fits', fr: 'Aucun jeu ne correspond', ar: 'لا توجد لعبة مناسبة' },
  noneText: { en: 'Try fewer filters, or another word.', fr: 'Essayez avec moins de filtres ou un autre mot.', ar: 'جرّب خيارات أقل أو كلمة أخرى.' },
  reset: { en: 'Show all games', fr: 'Afficher tous les jeux', ar: 'اعرض كل الألعاب' },
  more: { en: 'More for {title}', fr: 'Plus d’options : {title}', ar: 'خيارات أخرى: {title}' },
  play: { en: 'Play', fr: 'Jouer', ar: 'لعب' },
  present: { en: 'Present on the board', fr: 'Présenter au tableau', ar: 'عرض على اللوح' },
  print: { en: 'Print a worksheet', fr: 'Imprimer une fiche', ar: 'طباعة ورقة عمل' },
  ownVersion: { en: 'Make my own version', fr: 'Créer ma propre version', ar: 'إنشاء نسخة خاصة بي' },
  notCopied: { en: 'The copy could not be saved', fr: 'La copie n’a pas pu être enregistrée', ar: 'تعذّر حفظ النسخة' },
});

export const GAMES = definePlural('app.browse.count', {
  en: { one: '{count} game', other: '{count} games' },
  fr: { one: '{count} jeu', other: '{count} jeux' },
  ar: { zero: 'لا ألعاب', one: 'لعبة واحدة', two: 'لعبتان', few: '{count} ألعاب', many: '{count} لعبة', other: '{count} لعبة' },
});
export const STORIES = definePlural('app.browse.stories', {
  en: { one: '{count} story', other: '{count} stories' },
  fr: { one: '{count} histoire', other: '{count} histoires' },
  ar: { zero: 'لا قصص', one: 'قصة واحدة', two: 'قصتان', few: '{count} قصص', many: '{count} قصة', other: '{count} قصة' },
});
export const LESSONS = definePlural('app.browse.lessons', {
  en: { one: '{count} lesson', other: '{count} lessons' },
  fr: { one: '{count} leçon', other: '{count} leçons' },
  ar: { zero: 'لا دروس', one: 'درس واحد', two: 'درسان', few: '{count} دروس', many: '{count} درسًا', other: '{count} درس' },
});
