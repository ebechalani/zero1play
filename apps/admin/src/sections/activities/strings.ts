import type { Template } from '@zero1/core';
import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import { ENGINE_NAMES } from '@zero1/player';

export const S = defineStrings('admin.activities', {
  // The list
  text: {
    en: 'Every game that Zero1 brings along. Children get your changes with the next release.',
    fr: 'Tous les jeux proposés par Zero1. Les enfants reçoivent vos modifications avec la prochaine version.',
    ar: 'كل الألعاب التي يقدمها زيرو ون. تصل تعديلاتك إلى الأطفال مع الإصدار القادم.',
  },
  add: { en: 'New activity', fr: 'Nouvelle activité', ar: 'نشاط جديد' },
  empty: { en: 'No games yet', fr: 'Pas encore de jeu', ar: 'لا ألعاب بعد' },
  emptyText: { en: 'Choose a kind of game and a few pictures. The rest takes a minute.', fr: 'Choisissez un type de jeu et quelques images. Le reste prend une minute.', ar: 'اختر نوع اللعبة وبضع صور، والباقي يستغرق دقيقة.' },
  noWorld: { en: 'No world', fr: 'Aucun monde', ar: 'بلا عالم' },
  game: { en: 'Kind of game', fr: 'Type de jeu', ar: 'نوع اللعبة' },
  allGames: { en: 'All kinds of games', fr: 'Tous les types de jeux', ar: 'كل أنواع الألعاب' },
  unknownGame: { en: 'Unknown kind of game', fr: 'Type de jeu inconnu', ar: 'نوع لعبة غير معروف' },
  anyAge: { en: 'All ages', fr: 'Tous les âges', ar: 'كل الأعمار' },
  anyLanguage: { en: 'All languages', fr: 'Toutes les langues', ar: 'كل اللغات' },
  need: { en: 'Needs attention', fr: 'À vérifier', ar: 'يحتاج إلى مراجعة' },
  needsProblem: { en: 'With problems', fr: 'Avec des problèmes', ar: 'فيه مشكلات' },
  needsHome: { en: 'Ready, but nobody gets it', fr: 'Prêt, mais personne ne le reçoit', ar: 'جاهز، لكنه لا يصل إلى أحد' },
  checking: { en: 'Looking at the games…', fr: 'Vérification des jeux…', ar: 'جارٍ فحص الألعاب…' },
  byPath: { en: 'World by world', fr: 'Monde par monde', ar: 'حسب العالم' },
  byName: { en: 'By title', fr: 'Par titre', ar: 'حسب العنوان' },
  draftPicture: { en: '“{name}” is still a draft', fr: '« {name} » est encore un brouillon', ar: 'الصورة "{name}" ما زالت مسودة' },
  noHome: {
    en: 'Nobody gets it: it is in no pack, and not for everybody.',
    fr: 'Personne ne le reçoit : il n’est ni dans un pack, ni « Pour tout le monde ».',
    ar: 'لا يصل إلى أحد: ليس في أي حزمة وليس للجميع.',
  },

  // Several at once
  toWorld: { en: 'Move to a world', fr: 'Déplacer vers un monde', ar: 'نقل إلى عالم' },
  toWorldText: { en: 'They come after the games that are already on the path there.', fr: 'Ils s’ajoutent après les jeux déjà présents sur le parcours.', ar: 'توضع بعد الألعاب الموجودة على المسار هناك.' },
  makeLesson: { en: 'Make a lesson', fr: 'En faire une leçon', ar: 'إنشاء درس منها' },
  stillUsed: { en: 'These are still used:', fr: 'Encore utilisés :', ar: 'ما زالت مستخدمة:' },

  // Something new
  chooseTitle: { en: 'Which game shall it be?', fr: 'Quel jeu voulez-vous créer ?', ar: 'أي لعبة تريد؟' },
  chooseText: { en: 'Choose a kind of game, then its pictures. Everything can be changed afterwards.', fr: 'Choisissez un type de jeu, puis ses images. Tout reste modifiable ensuite.', ar: 'اختر نوع اللعبة ثم صورها. يمكن تغيير كل شيء لاحقًا.' },
  forWorld: { en: 'For “{name}”', fr: 'Pour « {name} »', ar: 'لعالم "{name}"' },
  matching: { en: 'Match and remember', fr: 'Associer et mémoriser', ar: 'مطابقة وتذكّر' },
  math: { en: 'Numbers', fr: 'Nombres', ar: 'أعداد' },
  language: { en: 'Words and sounds', fr: 'Mots et sons', ar: 'كلمات وأصوات' },
  logic: { en: 'Sort and think', fr: 'Trier et réfléchir', ar: 'تصنيف وتفكير' },
  coding: { en: 'First steps in coding', fr: 'Premiers pas en programmation', ar: 'خطوات أولى في البرمجة' },
  strategy: { en: 'Board games and skill', fr: 'Jeux de société et d’adresse', ar: 'ألعاب الطاولة والمهارة' },
  science: { en: 'Science and the world', fr: 'Sciences et découverte du monde', ar: 'العلوم واكتشاف العالم' },
  creative: { en: 'Drawing and music', fr: 'Dessin et musique', ar: 'الرسم والموسيقى' },
  digital: { en: 'Computers and safety', fr: 'Numérique et sécurité', ar: 'الحاسوب والأمان' },

  // Zero1 Magic
  magic: { en: 'Zero1 Magic', fr: 'Magie Zero1', ar: 'سحر زيرو ون' },
  magicText: { en: 'Choose a few pictures and see every game they can become.', fr: 'Choisissez quelques images et découvrez tous les jeux possibles.', ar: 'اختر بضع صور لترى كل الألعاب التي يمكن صنعها منها.' },
  noIdeas: { en: 'These pictures do not make a game yet', fr: 'Ces images ne suffisent pas encore pour un jeu', ar: 'لا تكفي هذه الصور لصنع لعبة بعد' },
  noIdeasText: { en: 'Add one or two more pictures.', fr: 'Ajoutez une ou deux images.', ar: 'أضف صورة أو صورتين.' },
  moreGames: { en: 'More games are possible', fr: 'D’autres jeux sont possibles', ar: 'يمكن صنع المزيد من الألعاب' },
  moreGamesText: {
    en: 'The library does not know everything about these pictures yet. What you fill in helps every game.',
    fr: 'La bibliothèque ne sait pas encore tout sur ces images. Ce que vous ajoutez ici sert à tous les jeux.',
    ar: 'لا تعرف المكتبة كل شيء عن هذه الصور بعد. ما تكتبه هنا يفيد كل الألعاب.',
  },
  review: { en: 'Look at every game before you set it to “Ready”.', fr: 'Vérifiez chaque jeu avant de le passer à « Prêt ».', ar: 'راجع كل لعبة قبل أن تجعل حالتها "جاهز".' },

  // In the studio
  duplicate: { en: 'Duplicate', fr: 'Dupliquer', ar: 'إنشاء نسخة' },
  newDraft: { en: '“{name}” is a new draft', fr: '« {name} » est un nouveau brouillon', ar: '"{name}" مسودة جديدة' },
  nextRelease: { en: 'Children get it with the next release.', fr: 'Les enfants le recevront avec la prochaine version.', ar: 'يصل إلى الأطفال مع الإصدار القادم.' },
  stopsRelease: { en: 'Something is still missing. As “ready” it would stop the next release.', fr: 'Il manque encore quelque chose. À l’état « Prêt », cela bloquerait la prochaine version.', ar: 'ما زال هناك شيء ناقص. إذا جعلت الحالة "جاهز" توقّف الإصدار القادم.' },

  factsText: {
    en: 'What you add goes into the library, for every game. Children get it with the next release.',
    fr: 'Ce que vous ajoutez est enregistré dans la bibliothèque, pour tous les jeux. Les enfants le reçoivent avec la prochaine version.',
    ar: 'ما تضيفه يُحفظ في المكتبة لكل الألعاب، ويصل إلى الأطفال مع الإصدار القادم.',
  },

  // The place on the path
  place: { en: 'Place', fr: 'Emplacement', ar: 'المكان' },
  noWorldText: {
    en: 'Without a world, children find this game only among all games and in its packs.',
    fr: 'Sans monde, les enfants trouvent ce jeu seulement parmi tous les jeux et dans ses packs.',
    ar: 'من دون عالم يجد الأطفال هذه اللعبة بين كل الألعاب وفي حزمها فقط.',
  },
  pathOf: { en: 'The path of “{name}”', fr: 'Le parcours de « {name} »', ar: 'مسار "{name}"' },
  firstHere: { en: 'This is the first game here. It wakes the island up.', fr: 'C’est le premier jeu ici. Il réveille l’île.', ar: 'هذه أول لعبة هنا، وهي توقظ الجزيرة.' },
  alwaysLast: { en: 'The challenge waits at the end of the path.', fr: 'Le défi attend au bout du parcours.', ar: 'التحدي ينتظر في نهاية المسار.' },
  challenge: { en: 'Challenge of this world', fr: 'Défi de ce monde', ar: 'تحدي هذا العالم' },
  challengeShort: { en: 'Challenge', fr: 'Défi', ar: 'تحدٍّ' },
  challengeText: { en: 'Always the last game of the path. Mastering it earns the reward of the world.', fr: 'Toujours le dernier jeu du parcours. Le réussir donne la récompense du monde.', ar: 'دائمًا آخر لعبة في المسار، وإتقانها يمنح مكافأة العالم.' },
  challengeTaken: { en: 'This world has one already: “{name}”.', fr: 'Ce monde en a déjà un : « {name} ».', ar: 'لهذا العالم تحدٍّ، وهو "{name}".' },
  roomMade: { en: 'The games of this path were numbered anew', fr: 'Les jeux de ce parcours ont été renumérotés', ar: 'أُعيد ترقيم ألعاب هذا المسار' },
});

/** What a kind of game is called. An activity may come from one that this portal does not know. */
export const gameName = (engineId: string): Phrase => (ENGINE_NAMES as Partial<Record<string, Phrase>>)[engineId] ?? S.unknownGame;

export const GROUPS: readonly { id: Template['group']; name: Phrase }[] = [
  { id: 'matching', name: S.matching },
  { id: 'math', name: S.math },
  { id: 'language', name: S.language },
  { id: 'logic', name: S.logic },
  { id: 'strategy', name: S.strategy },
  { id: 'science', name: S.science },
  { id: 'creative', name: S.creative },
  { id: 'coding', name: S.coding },
  { id: 'digital', name: S.digital },
];

export const P = {
  chosen: definePlural('admin.activities.chosen', {
    en: { one: '{count} chosen', other: '{count} chosen' },
    fr: { one: '{count} jeu choisi', other: '{count} jeux choisis' },
    ar: { zero: 'لم يُختر شيء', one: 'نشاط مختار', two: 'نشاطان مختاران', few: '{count} أنشطة مختارة', many: '{count} نشاطًا مختارًا', other: '{count} نشاط مختار' },
  }),
  changed: definePlural('admin.activities.changed', {
    en: { one: '{count} activity changed', other: '{count} activities changed' },
    fr: { one: '{count} activité modifiée', other: '{count} activités modifiées' },
    ar: { zero: 'لم يتغير أي نشاط', one: 'عُدّل نشاط واحد', two: 'عُدّل نشاطان', few: 'عُدّلت {count} أنشطة', many: 'عُدّل {count} نشاطًا', other: 'عُدّل {count} نشاط' },
  }),
  possible: definePlural('admin.activities.possible', {
    en: { one: '{count} game is possible', other: '{count} games are possible' },
    fr: { one: '{count} jeu possible', other: '{count} jeux possibles' },
    ar: { zero: 'لا ألعاب ممكنة', one: 'لعبة واحدة ممكنة', two: 'لعبتان ممكنتان', few: '{count} ألعاب ممكنة', many: '{count} لعبة ممكنة', other: '{count} لعبة ممكنة' },
  }),
  make: definePlural('admin.activities.make', {
    en: { one: 'Make this game', other: 'Make {count} games' },
    fr: { one: 'Créer ce jeu', other: 'Créer {count} jeux' },
    ar: { zero: 'إنشاء الألعاب', one: 'إنشاء هذه اللعبة', two: 'إنشاء لعبتين', few: 'إنشاء {count} ألعاب', many: 'إنشاء {count} لعبة', other: 'إنشاء {count} لعبة' },
  }),
  made: definePlural('admin.activities.made', {
    en: { one: '{count} new draft', other: '{count} new drafts' },
    fr: { one: '{count} nouveau brouillon', other: '{count} nouveaux brouillons' },
    ar: { zero: 'لا مسودات جديدة', one: 'مسودة جديدة', two: 'مسودتان جديدتان', few: '{count} مسودات جديدة', many: '{count} مسودة جديدة', other: '{count} مسودة جديدة' },
  }),
  deleteMany: definePlural('admin.activities.deleteMany', {
    en: { one: 'Delete {count} activity?', other: 'Delete {count} activities?' },
    fr: { one: 'Supprimer {count} activité ?', other: 'Supprimer {count} activités ?' },
    ar: { zero: 'لا شيء للحذف', one: 'حذف نشاط واحد؟', two: 'حذف نشاطين؟', few: 'حذف {count} أنشطة؟', many: 'حذف {count} نشاطًا؟', other: 'حذف {count} نشاط؟' },
  }),
  deleted: definePlural('admin.activities.deleted', {
    en: { one: '{count} activity deleted', other: '{count} activities deleted' },
    fr: { one: '{count} activité supprimée', other: '{count} activités supprimées' },
    ar: { zero: 'لم يُحذف شيء', one: 'حُذف نشاط واحد', two: 'حُذف نشاطان', few: 'حُذفت {count} أنشطة', many: 'حُذف {count} نشاطًا', other: 'حُذف {count} نشاط' },
  }),
  /** Below the path, when there is somebody to change places with. */
  dragPath: definePlural('admin.activities.dragPath', {
    en: { one: 'Drag this game before or behind the other one.', other: 'Drag this game to its place among the {count} others.' },
    fr: { one: 'Faites glisser ce jeu avant ou après l’autre.', other: 'Faites glisser ce jeu à sa place parmi les {count} autres.' },
    ar: { zero: '', one: 'اسحب هذه اللعبة إلى ما قبل الأخرى أو ما بعدها.', two: 'اسحب هذه اللعبة إلى مكانها بين اللعبتين الأخريين.', few: 'اسحب هذه اللعبة إلى مكانها بين {count} ألعاب أخرى.', many: 'اسحب هذه اللعبة إلى مكانها بين {count} لعبة أخرى.', other: 'اسحب هذه اللعبة إلى مكانها بين {count} لعبة أخرى.' },
  }),
};
