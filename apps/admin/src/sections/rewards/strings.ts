import type { Reward, RewardRule } from '@zero1/core';
import { definePlural, defineStrings, type Phrase, type PluralPhrase } from '@zero1/i18n';

export const S = defineStrings('admin.rewards', {
  // The list
  text: {
    en: 'What children can win, in the order in which the app shows it.',
    fr: 'Ce que les enfants peuvent gagner, dans l’ordre où l’application le montre.',
    ar: 'ما يمكن أن يربحه الأطفال، بالترتيب الذي يعرضه به التطبيق.',
  },
  add: { en: 'New reward', fr: 'Nouvelle récompense', ar: 'مكافأة جديدة' },
  empty: { en: 'There is nothing to win yet', fr: 'Il n’y a encore rien à gagner', ar: 'لا شيء يمكن ربحه بعد' },
  emptyText: { en: 'A small present after the first game is a good beginning.', fr: 'Un petit cadeau après le premier jeu est un bon début.', ar: 'هدية صغيرة بعد أول لعبة بداية جميلة.' },
  kind: { en: 'Kind', fr: 'Type', ar: 'النوع' },
  canWin: { en: '“{name}” can be won', fr: 'On peut gagner « {name} »', ar: 'يمكن ربح "{name}"' },
  turnedOn: { en: '“{name}” is switched on', fr: 'La récompense « {name} » est activée', ar: 'تم تفعيل "{name}"' },
  turnedOff: { en: '“{name}” is switched off. Children who have it keep it.', fr: 'La récompense « {name} » est désactivée. Les enfants qui l’ont la gardent.', ar: 'تم إيقاف "{name}"، ومن حصل عليها يحتفظ بها.' },

  // As children see it
  inApp: { en: 'What children see', fr: 'Ce que voient les enfants', ar: 'ما يراه الأطفال' },
  previewIn: { en: 'Language of the preview', fr: 'Langue de l’aperçu', ar: 'لغة المعاينة' },
  awaited: { en: 'While it is on its way', fr: 'En attendant de la gagner', ar: 'وهي في الطريق' },
  won: { en: 'When it is won', fr: 'Une fois gagnée', ar: 'عند ربحها' },
  noName: { en: 'No name yet', fr: 'Pas encore de nom', ar: 'بلا اسم بعد' },

  // Kind and picture
  whatIsIt: { en: 'What is it?', fr: 'Qu’est-ce que c’est ?', ar: 'ما هي؟' },
  picture: { en: 'Picture', fr: 'Image', ar: 'الصورة' },
  drawing: { en: 'Drawing {n}', fr: 'Dessin {n}', ar: 'الرسم {n}' },
  drawingOf: { en: 'Drawing {n}, as for “{name}”', fr: 'Dessin {n}, celui de « {name} »', ar: 'الرسم {n}، وهو رسم "{name}"' },
  sameLook: { en: '“{name}” looks exactly like this. Children could mix them up.', fr: '« {name} » a la même image. Les enfants pourraient les confondre.', ar: 'لمكافأة "{name}" الصورة نفسها، وقد يخلط الأطفال بينهما.' },
  ownPicture: { en: 'Your picture', fr: 'Votre image', ar: 'صورتك' },
  ownAdd: { en: 'Add your own picture', fr: 'Ajouter votre propre image', ar: 'إضافة صورة من عندك' },
  ownRemove: { en: 'Remove your picture', fr: 'Retirer votre image', ar: 'إزالة صورتك' },

  // The words
  words: { en: 'Name and description', fr: 'Nom et description', ar: 'الاسم والوصف' },
  wordsText: {
    en: 'Children read and hear them. A good description says what the child did, then something about the thing itself.',
    fr: 'Les enfants les lisent et les entendent. Une bonne description dit ce que l’enfant a fait, puis quelque chose sur l’objet.',
    ar: 'يقرأ الأطفال هذه الكلمات ويسمعونها. الوصف الجيد يذكر ما فعله الطفل، ثم شيئًا عن المكافأة نفسها.',
  },
  vowels: { en: 'The voice needs vowel marks in Arabic. They are missing in: {words}', fr: 'En arabe, la voix a besoin des voyelles. Il en manque sur : {words}', ar: 'يحتاج الصوت إلى الحركات في العربية، وهي ناقصة في: {words}' },
  stillFits: { en: 'The goal is a different one now. Does the description still fit?', fr: 'L’objectif a changé. La description convient-elle toujours ?', ar: 'تغيّر الهدف. هل ما زال الوصف مناسبًا؟' },

  // The rule
  rule: { en: 'How children win it', fr: 'Comment les enfants la gagnent', ar: 'كيف يربحها الأطفال' },
  goal: { en: 'The goal', fr: 'L’objectif', ar: 'الهدف' },
  howMany: { en: 'How many?', fr: 'Combien ?', ar: 'كم؟' },
  howOften: { en: 'How often?', fr: 'Combien de fois ?', ar: 'كم مرة؟' },
  whichWorld: { en: 'In which world?', fr: 'Dans quel monde ?', ar: 'في أي عالم؟' },
  anyWorld: { en: 'In all worlds', fr: 'Dans tous les mondes', ar: 'في كل العوالم' },
  whichGame: { en: 'Which kind of game?', fr: 'Quel type de jeu ?', ar: 'أي نوع من الألعاب؟' },
  anyGame: { en: 'Every kind', fr: 'Tous les types', ar: 'كل الأنواع' },
  whichStory: { en: 'Which story?', fr: 'Quelle histoire ?', ar: 'أي قصة؟' },
  goneWorld: { en: 'A world that no longer exists', fr: 'Un monde qui n’existe plus', ar: 'عالم لم يعد موجودًا' },
  goneStory: { en: 'A story that no longer exists', fr: 'Une histoire qui n’existe plus', ar: 'قصة لم تعد موجودة' },
  upTo: { en: 'Possible today: up to {n}.', fr: 'Possible aujourd’hui : jusqu’à {n}.', ar: 'الممكن اليوم: حتى {n}.' },

  // The sentence of a rule
  welcome: { en: 'Every child gets it at the start', fr: 'Chaque enfant la reçoit au début', ar: 'يحصل عليها كل طفل في البداية' },
  challengeOf: { en: 'Win 2 stars in the challenge of {world}', fr: 'Gagner 2 étoiles au défi de « {world} »', ar: 'الفوز بنجمتين في تحدي {world}' },
  mission: { en: 'Finish the story “{title}”', fr: 'Terminer l’histoire « {title} »', ar: 'إكمال قصة "{title}"' },
  anyStory: { en: 'Finish a story', fr: 'Terminer une histoire', ar: 'إكمال قصة' },
  ofKind: { en: '{what} of the kind “{kind}”', fr: '{what} du type « {kind} »', ar: '{what} من نوع "{kind}"' },
  inWorld: { en: '{what} in {world}', fr: '{what} dans « {world} »', ar: '{what} في {world}' },

  // What stands in the way of a goal
  notOnMap: { en: '“{world}” is not on the map, so children do not see where to play.', fr: '« {world} » n’est pas sur la carte : les enfants ne voient pas où jouer.', ar: 'عالم "{world}" ليس على الخريطة، فلا يرى الأطفال أين يلعبون.' },
  worldGone: { en: 'The world of this goal no longer exists.', fr: 'Le monde de cet objectif n’existe plus.', ar: 'عالم هذا الهدف لم يعد موجودًا.' },
  noChallenge: { en: 'There is no challenge yet, but the app would send children to look for one.', fr: 'Il n’y a pas encore de défi, mais l’application inviterait les enfants à le chercher.', ar: 'لا يوجد تحدٍّ بعد، لكن التطبيق سيدعو الأطفال إلى البحث عنه.' },
  storyGone: { en: 'The story of this goal no longer exists.', fr: 'L’histoire de cet objectif n’existe plus.', ar: 'قصة هذا الهدف لم تعد موجودة.' },
  notReady: { en: 'This story is not ready, so nobody can finish it.', fr: 'Cette histoire n’est pas prête : personne ne peut la terminer.', ar: 'هذه القصة ليست جاهزة، فلا يمكن لأحد إكمالها.' },
  tooMany: { en: 'Nobody can reach this. Possible today: {n}.', fr: 'Personne ne peut y arriver. Possible aujourd’hui : {n}.', ar: 'لا يمكن لأحد بلوغ هذا. الممكن اليوم: {n}.' },
  tooManyIn: { en: 'Nobody who plays in this language can reach it: {languages}. Possible there today: {n}.', fr: 'Personne ne peut y arriver dans cette langue : {languages}. Possible aujourd’hui : {n}.', ar: 'لا يمكن بلوغ هذا لمن يلعب بهذه اللغة: {languages}. الممكن فيها اليوم: {n}.' },
  onlyPacks: { en: 'Children only reach this with games from packs. Possible without packs: {n}.', fr: 'Les enfants n’y arrivent qu’avec les jeux des packs. Possible sans packs : {n}.', ar: 'لا يبلغ الأطفال هذا إلا بألعاب من الحزم. الممكن من دونها: {n}.' },
  alsoGiven: { en: 'It is also a present at the end of a game or a story, whatever the goal says.', fr: 'C’est aussi un cadeau à la fin d’un jeu ou d’une histoire, quel que soit l’objectif.', ar: 'وهي أيضًا هدية في نهاية لعبة أو قصة، مهما كان الهدف.' },

  // On or off, and deleting
  winning: { en: 'In the app', fr: 'Dans l’application', ar: 'في التطبيق' },
  on: { en: 'Can be won', fr: 'On peut la gagner', ar: 'يمكن ربحها' },
  onText: { en: 'Children win it as soon as they reach the goal.', fr: 'Les enfants la gagnent dès qu’ils atteignent l’objectif.', ar: 'يربحها الأطفال فور بلوغ الهدف.' },
  onStatus: { en: 'Children can win it once the status is “Ready”.', fr: 'Les enfants pourront la gagner quand l’état sera « Prêt ».', ar: 'يمكن للأطفال ربحها عندما تصبح الحالة "جاهز".' },
  offText: { en: 'With the next release nobody else wins it. Children who have it keep it.', fr: 'Avec la prochaine version, plus personne ne la gagne. Les enfants qui l’ont la gardent.', ar: 'مع الإصدار القادم لن يربحها أحد بعد الآن، ومن حصل عليها يحتفظ بها.' },
  takenAway: {
    en: 'With this status it also disappears from the rooms of children who have won it. To let them keep it, choose “Ready” and switch it off here.',
    fr: 'Avec cet état, elle disparaît aussi de la chambre des enfants qui l’ont gagnée. Pour qu’ils la gardent, choisissez « Prêt » et désactivez-la ici.',
    ar: 'بهذه الحالة تختفي أيضًا من غرف الأطفال الذين ربحوها. لكي يحتفظوا بها، اختر "جاهز" وأوقفها من هنا.',
  },
  deleteText: {
    en: 'Children may have won it already. If you delete it, it disappears from their rooms with the next release. If you switch it off, they keep it, and nobody else wins it.',
    fr: 'Des enfants l’ont peut-être déjà gagnée. Si vous la supprimez, elle disparaît de leur chambre avec la prochaine version. Si vous la désactivez, ils la gardent et plus personne ne la gagne.',
    ar: 'ربما ربحها أطفال من قبل. إذا حذفتها فستختفي من غرفهم مع الإصدار القادم. أما إذا أوقفتها فيحتفظون بها ولا يربحها أحد غيرهم.',
  },
  deleteOff: {
    en: 'It is switched off, so nobody else wins it. If you delete it, it also disappears from the rooms of children who have it, with the next release.',
    fr: 'Elle est désactivée : plus personne ne la gagne. Si vous la supprimez, elle disparaît aussi de la chambre des enfants qui l’ont, avec la prochaine version.',
    ar: 'هي متوقفة الآن فلا يربحها أحد. إذا حذفتها فستختفي أيضًا من غرف الأطفال الذين حصلوا عليها مع الإصدار القادم.',
  },
  switchOff: { en: 'Switch it off', fr: 'La désactiver', ar: 'إيقافها' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  deleteAnyway: { en: 'Delete it anyway', fr: 'La supprimer quand même', ar: 'حذفها رغم ذلك' },
});

/** What the kinds of rewards are called, all of them and one of them. */
export const TYPES = defineStrings('admin.rewards.types', {
  badge: { en: 'Badges', fr: 'Badges', ar: 'أوسمة' },
  trophy: { en: 'Cups', fr: 'Coupes', ar: 'كؤوس' },
  furniture: { en: 'Furniture', fr: 'Meubles', ar: 'أثاث' },
  plant: { en: 'Plants', fr: 'Plantes', ar: 'نباتات' },
  pet: { en: 'Pets', fr: 'Animaux', ar: 'حيوانات أليفة' },
  decoration: { en: 'Decorations', fr: 'Décorations', ar: 'زينة' },
  invention: { en: 'Inventions', fr: 'Inventions', ar: 'اختراعات' },
  wallpaper: { en: 'Wallpapers', fr: 'Papiers peints', ar: 'ورق جدران' },
  accessory: { en: 'Clothes', fr: 'Tenues', ar: 'ملابس' },
}) satisfies Record<Reward['type'], Phrase>;
export const TYPE = defineStrings('admin.rewards.type', {
  badge: { en: 'A badge for the trophy cabinet', fr: 'Un badge pour la vitrine', ar: 'وسام لخزانة الجوائز' },
  trophy: { en: 'A cup for the trophy cabinet', fr: 'Une coupe pour la vitrine', ar: 'كأس لخزانة الجوائز' },
  furniture: { en: 'Furniture for the room', fr: 'Un meuble pour la chambre', ar: 'قطعة أثاث للغرفة' },
  plant: { en: 'A plant for the room', fr: 'Une plante pour la chambre', ar: 'نبتة للغرفة' },
  pet: { en: 'A pet for the room', fr: 'Un animal pour la chambre', ar: 'حيوان أليف للغرفة' },
  decoration: { en: 'A decoration for the room', fr: 'Une décoration pour la chambre', ar: 'زينة للغرفة' },
  invention: { en: 'An invention for the room', fr: 'Une invention pour la chambre', ar: 'اختراع للغرفة' },
  wallpaper: { en: 'A wallpaper for the room', fr: 'Un papier peint pour la chambre', ar: 'ورق جدران للغرفة' },
  accessory: { en: 'Something to wear', fr: 'Une tenue à porter', ar: 'شيء للارتداء' },
}) satisfies Record<Reward['type'], Phrase>;

/** What to know about an own picture for each kind. */
const OWN = defineStrings('admin.rewards.own', {
  plain: { en: 'Best without a background: PNG, WebP or SVG.', fr: 'De préférence à fond transparent : PNG, WebP ou SVG.', ar: 'يُفضّل من دون خلفية: PNG أو WebP أو SVG.' },
  stands: {
    en: 'It will stand in the room, so choose a picture without a background and without empty space below: PNG, WebP or SVG.',
    fr: 'Elle sera posée dans la chambre : choisissez une image à fond transparent, sans vide en dessous. PNG, WebP ou SVG.',
    ar: 'ستوضع في الغرفة، فاختر صورة من دون خلفية ومن دون فراغ في أسفلها: PNG أو WebP أو SVG.',
  },
  wall: {
    en: 'It fills the whole wall behind everything else. A wide and calm picture works best.',
    fr: 'Elle couvre tout le mur, derrière tout le reste. Une image large et calme convient le mieux.',
    ar: 'تملأ الجدار كله خلف كل الأشياء الأخرى. الأنسب صورة عريضة وهادئة.',
  },
  worn: {
    en: 'Clothes have to fit every animal, so only these drawings can be worn.',
    fr: 'Une tenue doit aller à chaque animal. Seuls ces dessins peuvent donc être portés.',
    ar: 'يجب أن تناسب الملابس كل الحيوانات، لذلك لا يمكن ارتداء غير هذه الرسوم.',
  },
});
export const OWN_HELP: Record<Reward['type'], Phrase> = {
  badge: OWN.plain,
  trophy: OWN.plain,
  furniture: OWN.stands,
  plant: OWN.stands,
  pet: OWN.stands,
  decoration: OWN.stands,
  invention: OWN.stands,
  wallpaper: OWN.wall,
  accessory: OWN.worn,
};

type RuleKind = RewardRule['kind'];

export const RULES = defineStrings('admin.rewards.rules', {
  stars: { en: 'Stars', fr: 'Des étoiles', ar: 'نجوم' },
  activities: { en: 'Different games', fr: 'Des jeux différents', ar: 'ألعاب مختلفة' },
  worlds: { en: 'Different worlds', fr: 'Des mondes différents', ar: 'عوالم مختلفة' },
  mastery: { en: 'Big challenges', fr: 'De grands défis', ar: 'تحديات كبيرة' },
  improvement: { en: 'Doing better', fr: 'Des progrès', ar: 'التحسن' },
  perseverance: { en: 'Not giving up', fr: 'De la persévérance', ar: 'المثابرة' },
  surprises: { en: 'Hidden discoveries', fr: 'Des découvertes cachées', ar: 'اكتشافات مخفية' },
  mission: { en: 'A story', fr: 'Une histoire', ar: 'قصة' },
  welcome: { en: 'A welcome present', fr: 'Un cadeau de bienvenue', ar: 'هدية ترحيب' },
}) satisfies Record<RuleKind, Phrase>;

/** What exactly counts. */
export const COUNTS = defineStrings('admin.rewards.counts', {
  stars: { en: 'A game gives up to three stars. The best result of each game counts.', fr: 'Un jeu donne jusqu’à trois étoiles. Le meilleur résultat de chaque jeu compte.', ar: 'تمنح اللعبة حتى ثلاث نجوم، وتُحسب أفضل نتيجة في كل لعبة.' },
  activities: { en: 'Every game counts once, however often it is played.', fr: 'Chaque jeu compte une fois, même si l’enfant y rejoue.', ar: 'تُحسب كل لعبة مرة واحدة مهما تكررت.' },
  worlds: { en: 'One finished game in a world is enough.', fr: 'Un seul jeu terminé dans un monde suffit.', ar: 'تكفي لعبة واحدة مكتملة في العالم.' },
  mastery: { en: 'The challenge is the last game of a path. It counts from two stars on.', fr: 'Le défi est le dernier jeu d’un parcours. Il compte à partir de deux étoiles.', ar: 'التحدي هو آخر لعبة في المسار، ويُحسب ابتداءً من نجمتين.' },
  improvement: {
    en: 'A game counts when it goes better than the last time, at the same level or a harder one.',
    fr: 'Un jeu compte quand il se passe mieux que la dernière fois, au même niveau ou à un niveau plus difficile.',
    ar: 'تُحسب اللعبة إذا كانت أفضل من المرة السابقة، في المستوى نفسه أو في مستوى أصعب.',
  },
  perseverance: {
    en: 'A game counts when a child makes several mistakes and still finishes it: at least two, or three for every ten questions.',
    fr: 'Un jeu compte quand l’enfant se trompe plusieurs fois et va quand même jusqu’au bout : au moins deux erreurs, ou trois pour dix questions.',
    ar: 'تُحسب اللعبة إذا أخطأ الطفل عدة مرات وأكملها رغم ذلك: خطآن على الأقل، أو ثلاثة أخطاء لكل عشرة أسئلة.',
  },
  surprises: { en: 'These are the things that you hide in the worlds. Each one counts once.', fr: 'Ce sont les objets que vous cachez dans les mondes. Chacun compte une fois.', ar: 'هي الأشياء التي تخفيها في العوالم، ويُحسب كل منها مرة واحدة.' },
  mission: { en: 'The child has to reach one of its endings.', fr: 'L’enfant doit arriver à l’une de ses fins.', ar: 'على الطفل أن يصل إلى إحدى نهاياتها.' },
  welcome: { en: 'It waits in the room, or comes with the first game.', fr: 'Elle attend dans la chambre, ou arrive avec le premier jeu.', ar: 'تنتظر الطفل في الغرفة، أو تصل مع أول لعبة.' },
}) satisfies Record<RuleKind, Phrase>;

/** The sentence of a rule with a number in it. */
export const GOALS = {
  stars: definePlural('admin.rewards.stars', {
    en: { one: 'Collect {count} star', other: 'Collect {count} stars' },
    fr: { one: 'Récolter {count} étoile', other: 'Récolter {count} étoiles' },
    ar: { zero: 'جمع النجوم', one: 'جمع نجمة واحدة', two: 'جمع نجمتين', few: 'جمع {count} نجوم', many: 'جمع {count} نجمة', other: 'جمع {count} نجمة' },
  }),
  activities: definePlural('admin.rewards.games', {
    en: { one: 'Finish {count} game', other: 'Finish {count} different games' },
    fr: { one: 'Terminer {count} jeu', other: 'Terminer {count} jeux différents' },
    ar: { zero: 'إكمال ألعاب', one: 'إكمال لعبة واحدة', two: 'إكمال لعبتين مختلفتين', few: 'إكمال {count} ألعاب مختلفة', many: 'إكمال {count} لعبة مختلفة', other: 'إكمال {count} لعبة مختلفة' },
  }),
  worlds: definePlural('admin.rewards.worlds', {
    en: { one: 'Finish a game in {count} world', other: 'Finish a game in {count} different worlds' },
    fr: { one: 'Terminer un jeu dans {count} monde', other: 'Terminer un jeu dans {count} mondes différents' },
    ar: { zero: 'إكمال لعبة في العوالم', one: 'إكمال لعبة في عالم واحد', two: 'إكمال لعبة في عالمين مختلفين', few: 'إكمال لعبة في {count} عوالم مختلفة', many: 'إكمال لعبة في {count} عالمًا مختلفًا', other: 'إكمال لعبة في {count} عالم مختلف' },
  }),
  mastery: definePlural('admin.rewards.challenges', {
    en: { one: 'Win 2 stars in {count} challenge', other: 'Win 2 stars in {count} challenges' },
    fr: { one: 'Gagner 2 étoiles à {count} défi', other: 'Gagner 2 étoiles à {count} défis' },
    ar: { zero: 'الفوز بنجمتين في التحديات', one: 'الفوز بنجمتين في تحدٍّ واحد', two: 'الفوز بنجمتين في تحديين', few: 'الفوز بنجمتين في {count} تحديات', many: 'الفوز بنجمتين في {count} تحديًا', other: 'الفوز بنجمتين في {count} تحدٍّ' },
  }),
  improvement: definePlural('admin.rewards.better', {
    en: { one: 'Do better than last time', other: 'Do better than last time, {count} times' },
    fr: { one: 'Faire mieux que la dernière fois', other: 'Faire mieux que la dernière fois, {count} fois' },
    ar: { zero: 'التحسن عن المرة السابقة', one: 'التحسن عن المرة السابقة', two: 'التحسن عن المرة السابقة مرتين', few: 'التحسن عن المرة السابقة {count} مرات', many: 'التحسن عن المرة السابقة {count} مرة', other: 'التحسن عن المرة السابقة {count} مرة' },
  }),
  perseverance: definePlural('admin.rewards.tricky', {
    en: { one: 'Finish {count} game in spite of several mistakes', other: 'Finish {count} games in spite of several mistakes' },
    fr: { one: 'Terminer {count} jeu malgré plusieurs erreurs', other: 'Terminer {count} jeux malgré plusieurs erreurs' },
    ar: { zero: 'إكمال ألعاب رغم عدة أخطاء', one: 'إكمال لعبة واحدة رغم عدة أخطاء', two: 'إكمال لعبتين رغم عدة أخطاء', few: 'إكمال {count} ألعاب رغم عدة أخطاء', many: 'إكمال {count} لعبة رغم عدة أخطاء', other: 'إكمال {count} لعبة رغم عدة أخطاء' },
  }),
  surprises: definePlural('admin.rewards.hidden', {
    en: { one: 'Find {count} hidden discovery', other: 'Find {count} hidden discoveries' },
    fr: { one: 'Trouver {count} découverte cachée', other: 'Trouver {count} découvertes cachées' },
    ar: { zero: 'العثور على اكتشافات مخفية', one: 'العثور على اكتشاف مخفي واحد', two: 'العثور على اكتشافين مخفيين', few: 'العثور على {count} اكتشافات مخفية', many: 'العثور على {count} اكتشافًا مخفيًا', other: 'العثور على {count} اكتشاف مخفي' },
  }),
} satisfies Partial<Record<RuleKind, PluralPhrase>>;
