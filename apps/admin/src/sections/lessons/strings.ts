import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.lessons', {
  // The list
  text: {
    en: 'Games that belong together: a lesson puts them in a row, a story leads through them.',
    fr: 'Des jeux qui vont ensemble : une leçon les met à la suite, une histoire les relie.',
    ar: 'ألعاب مترابطة: الدرس يرتّبها واحدة بعد أخرى، والقصة تقود الأطفال عبرها.',
  },
  addLesson: { en: 'New lesson', fr: 'Nouvelle leçon', ar: 'درس جديد' },
  addStory: { en: 'New story', fr: 'Nouvelle histoire', ar: 'قصة جديدة' },
  lessons: { en: 'Lessons', fr: 'Leçons', ar: 'الدروس' },
  stories: { en: 'Stories', fr: 'Histoires', ar: 'القصص' },
  noLessons: { en: 'No lessons yet. Three to six games make a good one.', fr: 'Pas encore de leçon. Trois à six jeux suffisent.', ar: 'لا دروس بعد. من ثلاث إلى ست ألعاب تكفي لدرس جيد.' },
  noStories: { en: 'No stories yet.', fr: 'Pas encore d’histoire.', ar: 'لا قصص بعد.' },
  ages: { en: '{from} to {to} years', fr: '{from} à {to} ans', ar: 'العمر: من {from} إلى {to}' },

  // A lesson
  preview: { en: 'The lesson, as children see it', fr: 'La leçon, vue par les enfants', ar: 'الدرس كما يراه الأطفال' },
  games: { en: 'Games in this lesson', fr: 'Jeux de cette leçon', ar: 'ألعاب هذا الدرس' },
  gamesText: { en: 'Children play them in this order. The notes are for the teacher.', fr: 'Les enfants y jouent dans cet ordre. Les notes sont pour l’enseignant.', ar: 'يلعبها الأطفال بهذا الترتيب. الملاحظات للمعلم.' },
  addGames: { en: 'Add games', fr: 'Ajouter des jeux', ar: 'إضافة ألعاب' },
  noGames: { en: 'Which games belong together?', fr: 'Quels jeux vont ensemble ?', ar: 'ما الألعاب المناسبة لهذا الدرس؟' },
  noGamesText: { en: 'Begin with an easy one, and end with something to be proud of.', fr: 'Commencez par un jeu facile et terminez par une belle réussite.', ar: 'ابدأ بلعبة سهلة واختم بما يدعو إلى الفخر.' },
  isFull: { en: 'Sixty games are in it. That is the most a lesson can hold.', fr: 'Elle contient soixante jeux, le maximum pour une leçon.', ar: 'في الدرس ستون لعبة، وهذا أقصى ما يتسع له.' },
  allGames: { en: 'All games', fr: 'Tous les jeux', ar: 'كل الألعاب' },
  note: { en: 'Note for the teacher', fr: 'Note pour l’enseignant', ar: 'ملاحظة للمعلم' },
  noteLang: { en: 'Language of the notes', fr: 'Langue des notes', ar: 'لغة الملاحظات' },
  gone: { en: 'This game does not exist any more', fr: 'Ce jeu n’existe plus', ar: 'هذه اللعبة لم تعد موجودة' },
  notReady: { en: 'Children skip this game until it is ready.', fr: 'Les enfants sautent ce jeu tant qu’il n’est pas prêt.', ar: 'يتخطى الأطفال هذه اللعبة إلى أن تصبح جاهزة.' },
  about: { en: 'Title and description', fr: 'Titre et description', ar: 'العنوان والوصف' },
  titleHint: { en: 'Good morning, numbers!', fr: 'Bonjour les nombres !', ar: 'صباح الخير أيتها الأعداد!' },
  look: { en: 'Look and age', fr: 'Apparence et âge', ar: 'المظهر والعمر' },
  cover: { en: 'Cover picture', fr: 'Image de couverture', ar: 'صورة الغلاف' },
  coverHelp: { en: 'Without one, the first games are the cover.', fr: 'Sans choix, les premiers jeux servent de couverture.', ar: 'من دونها تكون الألعاب الأولى هي الغلاف.' },
  try: { en: 'Try it', fr: 'Essayer', ar: 'تجربة' },
  tryFrom: { en: 'Try “{name}”', fr: 'Essayer « {name} »', ar: 'تجربة "{name}"' },
  leaveTry: { en: 'Back to the lesson', fr: 'Retour à la leçon', ar: 'العودة إلى الدرس' },

  // A story
  storyWorld: { en: 'Its world', fr: 'Son monde', ar: 'عالمها' },
  storyWorldText: { en: 'Children find it on the island of this world, and among all games.', fr: 'Les enfants la trouvent sur l’île de ce monde et parmi tous les jeux.', ar: 'يجدها الأطفال على جزيرة هذا العالم وبين كل الألعاب.' },
  changeGame: { en: 'Open this game', fr: 'Ouvrir ce jeu', ar: 'فتح هذه اللعبة' },
});

export const P = {
  scenes: definePlural('admin.lessons.scenes', {
    en: { one: '{count} scene', other: '{count} scenes' },
    fr: { one: '{count} scène', other: '{count} scènes' },
    ar: { zero: 'لا مشاهد', one: 'مشهد واحد', two: 'مشهدان', few: '{count} مشاهد', many: '{count} مشهدًا', other: '{count} مشهد' },
  }),
};
