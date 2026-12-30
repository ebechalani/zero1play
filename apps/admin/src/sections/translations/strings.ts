import type { IconName } from '@zero1/art';
import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import type { Hint } from './check.ts';
import type { Group, NamedPlace } from './places.ts';

export const S = defineStrings('admin.translations', {
  text: {
    en: 'Every text of the app in three languages. What you change here goes out with the next release.',
    fr: 'Tous les textes de l’application en trois langues. Ce que vous changez ici part avec la prochaine version.',
    ar: 'كل نصوص التطبيق بثلاث لغات. ما تغيّره هنا يصدر مع الإصدار القادم.',
  },
  help: {
    en: 'Write over a text to change it, or empty its field to get the original back. The app fills in the parts in braces, such as {example}, so they have to stay.',
    fr: 'Écrivez par-dessus un texte pour le modifier, ou videz son champ pour retrouver l’original. L’application remplit les parties entre accolades, comme {example} : elles doivent rester.',
    ar: 'اكتب فوق النص لتغييره، أو أفرغ حقله ليعود النص الأصلي. يملأ التطبيق الأجزاء التي بين قوسين مثل {example}، لذلك يجب أن تبقى.',
  },

  // Finding a text
  place: { en: 'Place in the app', fr: 'Endroit dans l’application', ar: 'المكان في التطبيق' },
  allPlaces: { en: 'The whole app', fr: 'Toute l’application', ar: 'التطبيق كله' },
  onlyOwn: { en: 'Only changed texts', fr: 'Seulement les textes modifiés', ar: 'النصوص المعدّلة فقط' },
  elsewhere: {
    en: 'Try another word. The names of pictures, games and worlds are in their own sections.',
    fr: 'Essayez un autre mot. Les noms des images, des jeux et des mondes sont dans leurs propres rubriques.',
    ar: 'جرّب كلمة أخرى. أسماء الصور والألعاب والعوالم موجودة في أقسامها.',
  },
  noneOwn: { en: 'No text has been changed yet', fr: 'Aucun texte n’a encore été modifié', ar: 'لم يُعدَّل أي نص بعد' },
  noneOwnText: { en: 'All of them are as they came with the app.', fr: 'Tous sont dans leur version d’origine.', ar: 'كلها كما جاءت مع التطبيق.' },

  // One text
  original: { en: 'Original', fr: 'Texte d’origine', ar: 'النص الأصلي' },
  putBack: { en: 'Put it back', fr: 'Le rétablir', ar: 'إعادته' },
  missing: { en: 'Not saved yet. This is missing:', fr: 'Pas encore enregistré. Il manque :', ar: 'لم يُحفظ بعد. ينقصه:' },
  insert: { en: 'Add {slot}', fr: 'Ajouter {slot}', ar: 'إضافة {slot}' },
  unknown: { en: 'Not saved yet. The app cannot fill in {slots} here.', fr: 'Pas encore enregistré. L’application ne peut pas remplir {slots} ici.', ar: 'لم يُحفظ بعد. لا يستطيع التطبيق ملء {slots} هنا.' },
  vowels: { en: 'Children hear this text. Vowel marks are missing in: {words}', fr: 'Les enfants entendent ce texte. Il manque des voyelles sur : {words}', ar: 'يسمع الأطفال هذا النص، والحركات ناقصة في: {words}' },

  // For which numbers a form is there
  forNumbers: { en: 'For {numbers}', fr: 'Pour {numbers}', ar: 'للعدد {numbers}' },
  and: { en: '{from} and {to}', fr: '{from} et {to}', ar: '{from} و{to}' },
  to: { en: '{from} to {to}', fr: '{from} à {to}', ar: '{from} إلى {to}' },
  andMore: { en: '{from} and more', fr: '{from} et plus', ar: '{from} وأكثر' },
  comma: { en: ', ', fr: ', ', ar: '، ' },

  // Saving
  failed: { en: 'The texts could not be saved', fr: 'Les textes n’ont pas pu être enregistrés', ar: 'تعذّر حفظ النصوص' },
  show: { en: 'Show it', fr: 'Le montrer', ar: 'عرضه' },
  isBack: { en: '“{text}” is back', fr: '« {text} » est de retour', ar: 'عاد النص "{text}"' },
});

export const HINTS = defineStrings('admin.translations.hints', {
  emoji: { en: 'Emoji look different on every device. The app does without them.', fr: 'Les émojis changent d’un appareil à l’autre. L’application s’en passe.', ar: 'تختلف الرموز التعبيرية من جهاز إلى آخر، ولا يستعملها التطبيق.' },
  space: { en: 'French has a space before signs such as ! and ?', fr: 'En français, il y a une espace avant les signes comme ! et ?', ar: 'في الفرنسية مسافة قبل علامات مثل علامة التعجب وعلامة الاستفهام.' },
  sign: { en: 'Arabic has a comma, a semicolon and a question mark of its own.', fr: 'L’arabe a sa propre virgule, son point-virgule et son point d’interrogation.', ar: 'للعربية فاصلتها وعلامة استفهامها: ، ؛ ؟' },
}) satisfies Record<Hint, Phrase>;

export const GROUPS = defineStrings('admin.translations.groups', {
  children: { en: 'For children', fr: 'Pour les enfants', ar: 'للأطفال' },
  games: { en: 'The games', fr: 'Les jeux', ar: 'الألعاب' },
  grownUps: { en: 'For teachers and parents', fr: 'Pour les enseignants et les parents', ar: 'للمعلمين والأهل' },
  everywhere: { en: 'Everywhere', fr: 'Partout', ar: 'في كل مكان' },
}) satisfies Record<Group, Phrase>;

export const PLACES = defineStrings('admin.translations.places', {
  home: { en: 'Home and messages', fr: 'Accueil et messages', ar: 'البداية والرسائل' },
  worlds: { en: 'Worlds', fr: 'Mondes', ar: 'العوالم' },
  playing: { en: 'While playing', fr: 'Pendant le jeu', ar: 'أثناء اللعب' },
  looks: { en: 'Players and their look', fr: 'Joueurs et apparence', ar: 'اللاعبون ومظهرهم' },
  room: { en: 'My world and presents', fr: 'Mon monde et les cadeaux', ar: 'عالمي والهدايا' },
  earning: { en: 'How to win a present', fr: 'Comment gagner un cadeau', ar: 'كيف تُربح الهدايا' },
  trophies: { en: 'Trophies, passport and certificates', fr: 'Trophées, passeport et diplômes', ar: 'الجوائز وجواز السفر والشهادات' },
  browse: { en: 'Finding games', fr: 'Trouver des jeux', ar: 'البحث عن الألعاب' },
  create: { en: 'Create', fr: 'Créer', ar: 'إنشاء' },
  activities: { en: 'My activities', fr: 'Mes activités', ar: 'أنشطتي' },
  studio: { en: 'Studio', fr: 'Atelier', ar: 'الاستوديو' },
  stories: { en: 'Making stories', fr: 'Créer des histoires', ar: 'تأليف القصص' },
  pictures: { en: 'Picture library', fr: 'Bibliothèque d’images', ar: 'مكتبة الصور' },
  present: { en: 'Showing to the class', fr: 'Montrer à la classe', ar: 'العرض أمام الصف' },
  worksheets: { en: 'Worksheets', fr: 'Fiches', ar: 'أوراق العمل' },
  packs: { en: 'Packs', fr: 'Packs', ar: 'الحزم' },
  progress: { en: 'Progress', fr: 'Progrès', ar: 'التقدم' },
  settings: { en: 'Settings', fr: 'Réglages', ar: 'الإعدادات' },
  fields: { en: 'Buttons and fields', fr: 'Boutons et champs', ar: 'الأزرار والحقول' },
  levels: { en: 'Ages and levels', fr: 'Âges et niveaux', ar: 'الأعمار والمستويات' },
  messages: { en: 'Starting, saving and problems', fr: 'Démarrage, enregistrement et problèmes', ar: 'التشغيل والحفظ والمشكلات' },
}) satisfies Record<NamedPlace, Phrase>;

export const PLACE_ICONS: Record<NamedPlace, IconName> = {
  home: 'home',
  worlds: 'worlds',
  playing: 'play',
  looks: 'avatar',
  room: 'room',
  earning: 'gift',
  trophies: 'trophy',
  browse: 'search',
  create: 'create',
  activities: 'activities',
  studio: 'edit',
  stories: 'lesson',
  pictures: 'image',
  present: 'present',
  worksheets: 'worksheet',
  packs: 'packs',
  progress: 'chart',
  settings: 'settings',
  fields: 'touch',
  levels: 'sliders',
  messages: 'cloud',
};

export const P = {
  texts: definePlural('admin.translations.texts', {
    en: { one: '{count} text', other: '{count} texts' },
    fr: { one: '{count} texte', other: '{count} textes' },
    ar: { zero: 'لا نصوص', one: 'نص واحد', two: 'نصان', few: '{count} نصوص', many: '{count} نصًا', other: '{count} نص' },
  }),
  incomplete: definePlural('admin.translations.incomplete', {
    en: { one: '{count} text is not saved yet: a part in braces is not right', other: '{count} texts are not saved yet: a part in braces is not right' },
    fr: { one: '{count} texte n’est pas encore enregistré : une partie entre accolades ne va pas', other: '{count} textes ne sont pas encore enregistrés : une partie entre accolades ne va pas' },
    ar: {
      zero: 'كل النصوص محفوظة',
      one: 'نص واحد لم يُحفظ بعد: فيه جزء بين قوسين غير صحيح',
      two: 'نصان لم يُحفظا بعد: فيهما جزء بين قوسين غير صحيح',
      few: '{count} نصوص لم تُحفظ بعد: فيها جزء بين قوسين غير صحيح',
      many: '{count} نصًا لم تُحفظ بعد: فيها جزء بين قوسين غير صحيح',
      other: '{count} نص لم تُحفظ بعد: فيها جزء بين قوسين غير صحيح',
    },
  }),
};
