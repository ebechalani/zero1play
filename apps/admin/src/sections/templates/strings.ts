import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.templates', {
  parts: { en: 'Templates or levels', fr: 'Modèles ou niveaux', ar: 'القوالب أو المستويات' },
  templates: { en: 'Templates', fr: 'Modèles', ar: 'القوالب' },
  templatesText: {
    en: 'What a teacher can begin with: a game, how it is set, and a few words about it.',
    fr: 'Ce par quoi un enseignant peut commencer : un jeu, ses réglages et quelques mots pour le présenter.',
    ar: 'ما يمكن للمعلم أن يبدأ به: لعبة وإعداداتها وبضع كلمات تعرّف بها.',
  },
  levelsText: {
    en: 'What easy, medium and hard mean when a new game is made. Games that exist already keep their own values.',
    fr: 'Ce que facile, moyen et difficile veulent dire quand un nouveau jeu est créé. Les jeux qui existent déjà gardent leurs valeurs.',
    ar: 'ما يعنيه سهل ومتوسط وصعب عند إنشاء لعبة جديدة. أما الألعاب الموجودة فتحتفظ بقيمها.',
  },

  // The list
  add: { en: 'New template', fr: 'Nouveau modèle', ar: 'قالب جديد' },
  empty: { en: 'No templates yet', fr: 'Pas encore de modèle', ar: 'لا قوالب بعد' },
  emptyText: { en: 'Without them, teachers have nothing to begin a game with.', fr: 'Sans eux, les enseignants n’ont rien pour commencer un jeu.', ar: 'من دونها لا يجد المعلمون ما يبدؤون به لعبة.' },
  off: { en: 'Not offered', fr: 'Pas proposé', ar: 'غير معروض' },
  offeredOf: { en: 'Offer “{name}” to teachers', fr: 'Proposer « {name} » aux enseignants', ar: 'عرض "{name}" على المعلمين' },
  turnedOn: { en: '“{name}” is offered to teachers again', fr: '« {name} » est de nouveau proposé aux enseignants', ar: 'عاد "{name}" معروضًا على المعلمين' },
  turnedOff: { en: '“{name}” is no longer offered to teachers', fr: '« {name} » n’est plus proposé aux enseignants', ar: 'لم يعد "{name}" معروضًا على المعلمين' },

  // One template
  preview: { en: 'A real game with these settings', fr: 'Un vrai jeu avec ces réglages', ar: 'لعبة حقيقية بهذه الإعدادات' },
  gameStays: { en: 'It stays as it is, because games are made with this template.', fr: 'Il ne change plus, car des jeux utilisent ce modèle.', ar: 'يبقى كما هو، لأن ألعابًا صُنعت بهذا القالب.' },
  words: { en: 'What teachers read', fr: 'Ce que lisent les enseignants', ar: 'ما يقرؤه المعلمون' },
  wordsText: {
    en: 'The name is also the beginning of new titles, as in “Memory cards: Farm animals”. Children read these, so write the Arabic name with all vowel marks.',
    fr: 'Le nom sert aussi de début aux nouveaux titres, comme dans « Jeu de mémoire : Animaux de la ferme ». Les enfants les lisent : écrivez le nom arabe avec toutes ses voyelles.',
    ar: 'يبدأ بالاسم أيضًا عنوان كل لعبة جديدة، مثل "بطاقات الذاكرة: حيوانات المزرعة". يقرأ الأطفال هذه العناوين، فاكتب الاسم العربي بالتشكيل الكامل.',
  },
  group: { en: 'What it is good for', fr: 'À quoi il sert', ar: 'ما يصلح له' },
  offers: { en: 'For teachers', fr: 'Pour les enseignants', ar: 'للمعلمين' },
  offered: { en: 'Offered to teachers', fr: 'Proposé aux enseignants', ar: 'معروض على المعلمين' },
  offeredHelp: { en: 'When it is off, games that were made with it keep working.', fr: 'Si vous le désactivez, les jeux déjà créés continuent de fonctionner.', ar: 'عند إيقافه تبقى الألعاب المصنوعة به تعمل.' },

  // Settings
  backTo: { en: 'Back to {value}', fr: 'Revenir à {value}', ar: 'العودة إلى {value}' },
  word: { en: '“{value}”', fr: '« {value} »', ar: '"{value}"' },
  valueOn: { en: 'on', fr: 'activé', ar: 'مفعّل' },
  valueOff: { en: 'off', fr: 'désactivé', ar: 'غير مفعّل' },
  levelUsual: { en: 'All three levels are as usual.', fr: 'Les trois niveaux sont comme d’habitude.', ar: 'المستويات الثلاثة كالمعتاد.' },
  levelOwn: { en: 'Not as usual: {levels}', fr: 'Différent de l’habitude : {levels}', ar: 'مختلف عن المعتاد: {levels}' },

  // Trying it
  shownWith: { en: 'Shown with', fr: 'Montré avec', ar: 'معروض مع' },
  noGame: { en: 'There is no game of this kind to show it with yet.', fr: 'Il n’y a pas encore de jeu de ce type pour le montrer.', ar: 'لا توجد بعد لعبة من هذا النوع لعرضه بها.' },

  // Levels
  tryLevel: { en: 'Try it: {level}', fr: 'Essayer : {level}', ar: 'تجربة: {level}' },
  allUsual: { en: 'Everything as usual', fr: 'Tout comme d’habitude', ar: 'الكل كالمعتاد' },
  atLevel: { en: '{setting}, {level}', fr: '{setting}, {level}', ar: '{setting}، {level}' },
  onlyFor: { en: 'Only for: {variants}', fr: 'Seulement pour : {variants}', ar: 'فقط في: {variants}' },
  ownLevels: { en: 'These templates bring their own values:', fr: 'Ces modèles apportent leurs propres valeurs :', ar: 'لهذه القوالب قيمها الخاصة:' },
  levelsSaved: { en: 'The levels are saved', fr: 'Les niveaux sont enregistrés', ar: 'حُفظت المستويات' },
});

export const P = {
  changes: definePlural('admin.templates.changes', {
    en: { one: '{count} change', other: '{count} changes' },
    fr: { one: '{count} changement', other: '{count} changements' },
    ar: { zero: 'لا تغييرات', one: 'تغيير واحد', two: 'تغييران', few: '{count} تغييرات', many: '{count} تغييرًا', other: '{count} تغيير' },
  }),
};
