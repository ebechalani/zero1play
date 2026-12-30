import { definePlural, defineStrings, type Translatable } from '@zero1/i18n';
import type { Expression, StoryIssue } from '@zero1/core';

export const S = defineStrings('studio.story', {
  noTitle: { en: 'Give your story a name', fr: 'Donnez un nom à votre histoire', ar: 'اختر اسمًا لقصتك' },
  untitled: { en: 'Story without a name', fr: 'Histoire sans nom', ar: 'قصة من دون اسم' },
  ready: { en: 'Ready for children', fr: 'Prête pour les enfants', ar: 'جاهزة للأطفال' },
  notReady: { en: 'The story is not finished yet.', fr: 'L’histoire n’est pas encore terminée.', ar: 'القصة لم تكتمل بعد.' },
  show: { en: 'Show it', fr: 'Montrer', ar: 'إظهاره' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  trouble: { en: 'Something is missing here', fr: 'Il manque quelque chose ici', ar: 'ينقص شيء هنا' },
  language: { en: 'Language of the texts', fr: 'Langue des textes', ar: 'لغة النصوص' },

  // The map
  map: { en: 'The path of the story', fr: 'Le chemin de l’histoire', ar: 'مسار القصة' },
  mapHelp: {
    en: 'Arrow keys go from scene to scene. Alt with an arrow key moves a scene. Delete removes it.',
    fr: 'Les flèches passent d’une scène à l’autre. Alt + flèche déplace une scène. Suppr la retire.',
    ar: 'انتقل من مشهد إلى آخر بمفاتيح الأسهم، وانقل المشهد نفسه بمفتاح Alt مع سهم، واحذفه بمفتاح Delete.',
  },
  about: { en: 'About the story', fr: 'L’histoire', ar: 'عن القصة' },
  talk: { en: 'Somebody talks', fr: 'Quelqu’un parle', ar: 'حوار' },
  game: { en: 'A game', fr: 'Un jeu', ar: 'لعبة' },
  end: { en: 'The end', fr: 'La fin', ar: 'النهاية' },
  silent: { en: 'Nothing is said yet', fr: 'Rien n’est encore dit', ar: 'لم يُكتب شيء بعد' },
  gone: { en: 'This game is not here', fr: 'Ce jeu est introuvable', ar: 'هذه اللعبة غير موجودة هنا' },
  whatNext: { en: 'What happens next?', fr: 'Que se passe-t-il ensuite ?', ar: 'ماذا يحدث بعد ذلك؟' },
  addAfter: { en: 'Add something after “{name}”', fr: 'Ajouter quelque chose après « {name} »', ar: 'إضافة شيء بعد "{name}"' },
  addFirst: { en: 'Add something at the beginning', fr: 'Ajouter quelque chose au début', ar: 'إضافة شيء في البداية' },
  addHard: { en: 'Add something for children who found “{name}” hard', fr: 'Ajouter quelque chose pour les enfants qui ont trouvé « {name} » difficile', ar: 'إضافة شيء للأطفال الذين وجدوا "{name}" صعبة' },
  elsewhere: { en: 'Go to another scene…', fr: 'Aller à une autre scène…', ar: 'الانتقال إلى مشهد آخر…' },
  backToGame: { en: 'Back to the game', fr: 'Retour au jeu', ar: 'العودة إلى اللعبة' },
  backTo: { en: 'Back to “{name}”', fr: 'Retour à « {name} »', ar: 'العودة إلى "{name}"' },
  cut: { en: 'Remove this path', fr: 'Supprimer ce chemin', ar: 'إزالة هذا الطريق' },
  whereTo: { en: 'Where does the story go on? Touch a scene.', fr: 'Où l’histoire continue-t-elle ? Touchez une scène.', ar: 'أين تستمر القصة؟ المس مشهدًا.' },
  lost: { en: 'No path leads here yet', fr: 'Aucun chemin ne mène encore ici', ar: 'لا طريق يصل إلى هنا بعد' },
  full: { en: 'A story has room for 60 scenes.', fr: 'Une histoire peut contenir 60 scènes.', ar: 'تتسع القصة لستين مشهدًا.' },

  // Children who need more help
  hard: { en: 'If it was hard', fr: 'Si c’était difficile', ar: 'إذا كانت صعبة' },
  hardText: {
    en: 'Children who need more help can go a way of their own: somebody explains, or an easier game comes first.',
    fr: 'Les enfants qui ont besoin d’aide peuvent suivre leur propre chemin : quelqu’un explique, ou un jeu plus facile vient d’abord.',
    ar: 'يمكن للأطفال الذين يحتاجون إلى مساعدة أن يسلكوا طريقًا خاصًا بهم: تشرح لهم إحدى الشخصيات، أو تأتي لعبة أسهل أولًا.',
  },
  hardWhen: {
    en: 'It was hard when fewer than {share} % of the answers were right at the first try.',
    fr: 'C’était difficile si moins de {share} % des réponses étaient justes du premier coup.',
    ar: 'تُعدّ صعبة إذا كانت الإجابات الصحيحة من المحاولة الأولى أقل من {share}%.',
  },
  helper: { en: 'Somebody helps', fr: 'Quelqu’un aide', ar: 'شخصية تساعد' },
  easier: { en: 'Another game', fr: 'Un autre jeu', ar: 'لعبة أخرى' },

  // One scene
  scene: { en: 'The scene', fr: 'La scène', ar: 'المشهد' },
  toMap: { en: 'Back to the map', fr: 'Retour au plan', ar: 'العودة إلى المسار' },
  tryFrom: { en: 'Try it from here', fr: 'Essayer à partir d’ici', ar: 'تجربتها من هنا' },
  earlier: { en: 'Move it up', fr: 'Déplacer vers le haut', ar: 'نقله إلى الأعلى' },
  later: { en: 'Move it down', fr: 'Déplacer vers le bas', ar: 'نقله إلى الأسفل' },
  remove: { en: 'Delete this scene', fr: 'Supprimer cette scène', ar: 'حذف هذا المشهد' },
  removed: { en: '“{name}” deleted', fr: 'Scène supprimée : « {name} »', ar: 'حُذف "{name}"' },
  movedTo: { en: '“{name}” moved', fr: 'Scène déplacée : « {name} »', ar: 'نُقل "{name}"' },
  noBackground: { en: 'The usual place', fr: 'Le lieu habituel', ar: 'المكان المعتاد' },
  thing: { en: 'On the stage', fr: 'Sur la scène', ar: 'على المسرح' },
  noThing: { en: 'Nothing else', fr: 'Rien d’autre', ar: 'لا شيء آخر' },
  chooseThing: { en: 'What is on the stage?', fr: 'Qu’y a-t-il sur la scène ?', ar: 'ماذا يوجد على المسرح؟' },
  takeAway: { en: 'Take it away', fr: 'Retirer', ar: 'إزالته' },
  goOn: { en: 'Go on', fr: 'Continuer', ar: 'متابعة' },

  // Somebody talks
  lines: { en: 'What they say', fr: 'Ce qu’ils disent', ar: 'الحوار' },
  says: { en: 'What {name} says', fr: 'Ce que dit {name}', ar: 'كلام {name}' },
  addLine: { en: 'Another line', fr: 'Une autre réplique', ar: 'جملة أخرى' },
  enter: { en: 'Press Enter, and the other one answers.', fr: 'Appuyez sur Entrée, et l’autre répond.', ar: 'اضغط مفتاح Enter ليردّ المتكلم الآخر.' },
  removeLine: { en: 'Delete this line', fr: 'Supprimer cette réplique', ar: 'حذف هذه الجملة' },
  speaker: { en: '{name} speaks: {look}. Change', fr: '{name} parle : {look}. Modifier', ar: 'المتكلم: {name}، {look}. تغيير' },
  who: { en: 'Who speaks?', fr: 'Qui parle ?', ar: 'من يتكلم؟' },
  how: { en: 'Face and pose', fr: 'Expression et geste', ar: 'التعبير والحركة' },
  other: { en: 'Somebody else', fr: 'Quelqu’un d’autre', ar: 'شخصية أخرى' },
  voice: { en: 'Your voice', fr: 'Votre voix', ar: 'صوتك' },

  // A game
  takeOther: { en: 'Take another game', fr: 'Choisir un autre jeu', ar: 'اختيار لعبة أخرى' },
  goneText: { en: 'Children go on without it.', fr: 'Les enfants continuent sans lui.', ar: 'يتابع الأطفال من دونها.' },
  gameOver: { en: 'After the game the story goes on', fr: 'Après le jeu, l’histoire continue', ar: 'بعد اللعبة تستمر القصة' },

  // The end
  lastWords: { en: 'The last words', fr: 'Le mot de la fin', ar: 'كلمة الختام' },
  presentHelp: {
    en: 'Something for the child’s own room or outfit. Everybody gets it once, for finishing the story.',
    fr: 'Quelque chose pour la chambre ou la tenue de l’enfant. Chacun le reçoit une fois, en terminant l’histoire.',
    ar: 'شيء لغرفة الطفل أو لزيّه. يحصل عليه كل طفل مرة واحدة عند إكمال القصة.',
  },

  // The whole story
  title: { en: 'Title', fr: 'Titre', ar: 'العنوان' },
  description: { en: 'What it is about', fr: 'De quoi elle parle', ar: 'موضوع القصة' },
  descriptionHelp: { en: 'One or two sentences for grown-ups.', fr: 'Une ou deux phrases pour les adultes.', ar: 'جملة أو جملتان للكبار.' },
  howTo: {
    en: 'Touch a scene to write it. Touch a plus to add something, or drag a scene to another plus.',
    fr: 'Touchez une scène pour l’écrire. Touchez un « + » pour ajouter quelque chose, ou glissez une scène vers un autre « + ».',
    ar: 'المس مشهدًا لتكتبه. المس علامة الزائد لتضيف شيئًا، أو اسحب مشهدًا إلى علامة زائد أخرى.',
  },
});

export const LOOKS: Record<Expression, Translatable> = defineStrings('studio.story.looks', {
  idle: { en: 'Calm', fr: 'Calme', ar: 'هدوء' },
  explaining: { en: 'Explaining', fr: 'Explique', ar: 'شرح' },
  happy: { en: 'Happy', fr: 'Sourit', ar: 'سعادة' },
  thinking: { en: 'Thinking', fr: 'Réfléchit', ar: 'تفكير' },
  surprised: { en: 'Surprised', fr: 'S’étonne', ar: 'دهشة' },
  encouraging: { en: 'Encouraging', fr: 'Encourage', ar: 'تشجيع' },
  hint: { en: 'Has an idea', fr: 'A une idée', ar: 'فكرة' },
  waving: { en: 'Waving', fr: 'Fait signe', ar: 'تلويح' },
  walking: { en: 'Walking', fr: 'Marche', ar: 'مشي' },
  celebrating: { en: 'Celebrating', fr: 'Fait la fête', ar: 'احتفال' },
});

/** What to say about everything that `checkStory` finds. */
export const ISSUES: Record<StoryIssue['code'], Translatable> = defineStrings('studio.story.issues', {
  silent: { en: 'Some words are missing: “{name}”', fr: 'Il manque des mots : « {name} »', ar: 'تنقص بعض الكلمات: "{name}"' },
  open: { en: 'Nothing follows after “{name}”', fr: 'Rien ne suit après « {name} »', ar: 'لا شيء يأتي بعد "{name}"' },
  circle: { en: 'From “{name}” nobody gets to the end', fr: 'À partir de « {name} », personne n’arrive à la fin', ar: 'من "{name}" لا يصل أحد إلى النهاية' },
  untitled: { en: 'The story has no name yet', fr: 'L’histoire n’a pas encore de nom', ar: 'ليس للقصة اسم بعد' },
  'no-game': { en: 'A game is not here. Children go on without it.', fr: 'Un jeu est introuvable. Les enfants continuent sans lui.', ar: 'إحدى الألعاب غير موجودة هنا. يتابع الأطفال من دونها.' },
  unreached: { en: 'No path leads to “{name}”', fr: 'Aucun chemin ne mène à « {name} »', ar: 'لا طريق يصل إلى "{name}"' },
  untranslated: { en: 'Not written in {language} yet: “{name}”', fr: 'Texte à écrire ({language}) : « {name} »', ar: 'لم يُكتب بعد باللغة ({language}): "{name}"' },
});

export const LINES = definePlural('studio.story.lines', {
  en: { one: '{count} line', other: '{count} lines' },
  fr: { one: '{count} réplique', other: '{count} répliques' },
  ar: { zero: 'لا جمل', one: 'جملة واحدة', two: 'جملتان', few: '{count} جمل', many: '{count} جملة', other: '{count} جملة' },
});
