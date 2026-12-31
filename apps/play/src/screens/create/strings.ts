import type { Template } from '@zero1/core';
import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';

export const S = defineStrings('app.create', {
  title: { en: 'Create', fr: 'Créer', ar: 'إنشاء' },
  mine: { en: 'My activities', fr: 'Mes activités', ar: 'أنشطتي' },
  goOn: { en: 'Go on with', fr: 'Continuer', ar: 'متابعة العمل على' },
  noTitle: { en: 'Without a title', fr: 'Sans titre', ar: 'بلا عنوان' },
  story: { en: 'Tell a story', fr: 'Raconter une histoire', ar: 'تأليف قصة' },
  storyText: { en: 'Zero and One lead children through your games.', fr: 'Zéro et One guident les enfants à travers vos jeux.', ar: 'زيرو ووَن يرافقان الأطفال عبر ألعابك.' },
  ours: { en: 'Use one of our games', fr: 'Partir d’un de nos jeux', ar: 'استخدام لعبة جاهزة' },
  oursText: { en: 'Present it, print it, or change it for your class.', fr: 'Présentez-le, imprimez-le ou adaptez-le à votre classe.', ar: 'اعرضها على اللوح أو اطبعها أو عدّلها لتناسب صفك.' },
  lesson: { en: 'Put a lesson together', fr: 'Composer une leçon', ar: 'إعداد درس' },
  lessonText: { en: 'Games in a row, with your own notes, for the board.', fr: 'Des jeux à la suite, avec vos notes, pour le tableau.', ar: 'ألعاب متتالية للعرض على اللوح، مع ملاحظاتك الخاصة.' },
  choose: { en: 'Choose a game to begin', fr: 'Choisissez un jeu pour commencer', ar: 'اختر لعبة لتبدأ' },
  gone: { en: 'This activity is not on this device', fr: 'Cette activité n’est pas sur cet appareil', ar: 'هذا النشاط ليس على هذا الجهاز' },
  goneText: { en: 'It was deleted, or it was made on another computer.', fr: 'Elle a été supprimée ou créée sur un autre ordinateur.', ar: 'حُذف أو أُنشئ على جهاز آخر.' },
  noTemplate: { en: 'This game is not available here', fr: 'Ce jeu n’est pas disponible ici', ar: 'هذه اللعبة غير متاحة هنا' },
  failed: { en: 'That could not be saved', fr: 'L’enregistrement a échoué', ar: 'تعذّر الحفظ' },

  matching: { en: 'Match and remember', fr: 'Associer et mémoriser', ar: 'مطابقة وتذكّر' },
  math: { en: 'Numbers', fr: 'Nombres', ar: 'أعداد' },
  language: { en: 'Words and sounds', fr: 'Mots et sons', ar: 'كلمات وأصوات' },
  logic: { en: 'Sort and think', fr: 'Trier et réfléchir', ar: 'تصنيف وتفكير' },
  coding: { en: 'First steps in coding', fr: 'Premiers pas en programmation', ar: 'خطوات أولى في البرمجة' },
  strategy: { en: 'Board games and skill', fr: 'Jeux de société et d’adresse', ar: 'ألعاب الطاولة والمهارة' },
  science: { en: 'Science and the world', fr: 'Sciences et découverte du monde', ar: 'العلوم واكتشاف العالم' },
  creative: { en: 'Drawing and music', fr: 'Dessin et musique', ar: 'الرسم والموسيقى' },
  digital: { en: 'Computers and safety', fr: 'Numérique et sécurité', ar: 'الحاسوب والأمان' },

  finish: { en: 'Finish', fr: 'Terminer', ar: 'إنهاء' },
  finished: { en: 'Your game is ready', fr: 'Votre jeu est prêt', ar: 'لعبتك جاهزة' },
  play: { en: 'Play', fr: 'Jouer', ar: 'لعب' },
  present: { en: 'Present on the board', fr: 'Présenter au tableau', ar: 'عرض على اللوح' },
  print: { en: 'Print a worksheet', fr: 'Imprimer une fiche', ar: 'طباعة ورقة عمل' },
  export: { en: 'Save as a file', fr: 'Enregistrer dans un fichier', ar: 'حفظ في ملف' },
  more: { en: 'More games with these pictures', fr: 'D’autres jeux avec ces images', ar: 'ألعاب أخرى بهذه الصور' },

  magic: { en: 'Zero1 Magic', fr: 'Magie Zero1', ar: 'سحر زيرو ون' },
  magicText: { en: 'Choose a few pictures and see every game they can become.', fr: 'Choisissez quelques images et découvrez tous les jeux possibles.', ar: 'اختر بضع صور لترى كل الألعاب التي يمكن صنعها منها.' },
  magicOpen: { en: 'Try it', fr: 'Essayer', ar: 'تجربة' },
  request: { en: 'What would you like to do?', fr: 'Que voulez-vous faire ?', ar: 'ماذا تريد أن تفعل؟' },
  requestHint: { en: 'Count farm animals up to 5', fr: 'Compter les animaux de la ferme jusqu’à 5', ar: 'عدّ حيوانات المزرعة حتى 5' },
  requestHelp: { en: 'Read on this device with fixed rules, without artificial intelligence.', fr: 'Lu sur cet appareil avec des règles fixes, sans intelligence artificielle.', ar: 'يُقرأ على هذا الجهاز بقواعد ثابتة، من دون ذكاء اصطناعي.' },
  look: { en: 'Find pictures', fr: 'Trouver des images', ar: 'البحث عن صور' },
  understood: { en: 'What was understood', fr: 'Ce qui a été compris', ar: 'ما فُهم من طلبك' },
  notFound: { en: 'No pictures for: {words}', fr: 'Aucune image pour : {words}', ar: 'لا صور لهذه الكلمات: {words}' },
  askTopic: { en: 'Name a topic, such as animals, fruit or shapes.', fr: 'Indiquez un thème, par exemple les animaux, les fruits ou les formes.', ar: 'اذكر موضوعًا مثل الحيوانات أو الفواكه أو الأشكال.' },
  numbers: { en: 'Numbers {from} to {to}', fr: 'Nombres de {from} à {to}', ar: 'الأعداد من {from} إلى {to}' },
  chosen: { en: 'Your pictures', fr: 'Vos images', ar: 'صورك' },
  choosePictures: { en: 'Choose pictures', fr: 'Choisir des images', ar: 'اختيار الصور' },
  removePicture: { en: 'Take "{name}" out', fr: 'Retirer « {name} »', ar: 'إزالة "{name}"' },
  clear: { en: 'Clear', fr: 'Tout retirer', ar: 'إزالة الكل' },
  orSet: { en: 'Or take a ready-made set', fr: 'Ou prenez une collection toute prête', ar: 'أو اختر مجموعة جاهزة' },
  waiting: { en: 'Games appear here', fr: 'Les jeux apparaissent ici', ar: 'تظهر الألعاب هنا' },
  waitingText: { en: 'Choose at least two pictures, a set, or write what you want to do.', fr: 'Choisissez au moins deux images ou une collection, ou écrivez ce que vous voulez faire.', ar: 'اختر صورتين على الأقل أو مجموعة، أو اكتب ما تريد أن تفعله.' },
  noIdeas: { en: 'These pictures do not make a game yet', fr: 'Ces images ne suffisent pas encore pour un jeu', ar: 'لا تكفي هذه الصور لصنع لعبة بعد' },
  noIdeasText: { en: 'Add one or two more pictures.', fr: 'Ajoutez une ou deux images.', ar: 'أضف صورة أو صورتين.' },
  allIdeas: { en: 'Choose all', fr: 'Tout choisir', ar: 'اختيار الكل' },
  noneIdeas: { en: 'Choose none', fr: 'Ne rien choisir', ar: 'إلغاء الاختيار' },
  missing: { en: 'More games are possible', fr: 'D’autres jeux sont possibles', ar: 'يمكن صنع المزيد من الألعاب' },
  missingText: { en: 'Zero1 needs a little more information about these pictures. It is kept on this device.', fr: 'Zero1 a besoin de quelques informations sur ces images. Elles restent sur cet appareil.', ar: 'يحتاج زيرو ون إلى معلومات إضافية قليلة عن هذه الصور، وهي تبقى على هذا الجهاز.' },
  complete: { en: 'Fill in', fr: 'Compléter', ar: 'إكمال' },
  later: { en: 'Not now', fr: 'Pas maintenant', ar: 'ليس الآن' },
  save: { en: 'Save', fr: 'Enregistrer', ar: 'حفظ' },
  openOne: { en: 'Open in the studio', fr: 'Ouvrir dans l’atelier', ar: 'فتح في الاستوديو' },
  makeLesson: { en: 'Make a lesson', fr: 'En faire une leçon', ar: 'إنشاء درس' },
  makeGames: { en: 'Only the games', fr: 'Seulement les jeux', ar: 'الألعاب فقط' },
  review: { en: 'Look at every game before children play it.', fr: 'Vérifiez chaque jeu avant que les enfants y jouent.', ar: 'راجع كل لعبة قبل أن يلعبها الأطفال.' },
});

export const GAMES = definePlural('app.create.games', {
  en: { one: '{count} game', other: '{count} games' },
  fr: { one: '{count} jeu', other: '{count} jeux' },
  ar: { one: 'لعبة واحدة', two: 'لعبتان', few: '{count} ألعاب', many: '{count} لعبة', other: '{count} لعبة' },
});
export const CHOSEN = definePlural('app.create.chosen', {
  en: { one: '{count} game chosen', other: '{count} games chosen' },
  fr: { one: '{count} jeu choisi', other: '{count} jeux choisis' },
  ar: { zero: 'لم تُختر أي لعبة', one: 'اختيرت لعبة واحدة', two: 'اختيرت لعبتان', few: 'اختيرت {count} ألعاب', many: 'اختيرت {count} لعبة', other: 'اختيرت {count} لعبة' },
});
export const MADE = definePlural('app.create.made', {
  en: { one: '{count} new game in My activities', other: '{count} new games in My activities' },
  fr: { one: '{count} nouveau jeu dans « Mes activités »', other: '{count} nouveaux jeux dans « Mes activités »' },
  ar: { one: 'لعبة جديدة في "أنشطتي"', two: 'لعبتان جديدتان في "أنشطتي"', few: '{count} ألعاب جديدة في "أنشطتي"', many: '{count} لعبة جديدة في "أنشطتي"', other: '{count} لعبة جديدة في "أنشطتي"' },
});

/** In the order of the gallery. */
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
