import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.packs', {
  // The shelf
  text: {
    en: 'Boxes full of games. Families choose them in the app, and everything inside then works without internet.',
    fr: 'Des boîtes pleines de jeux. Les familles les choisissent dans l’application, puis tout fonctionne sans internet.',
    ar: 'حزم مليئة بالألعاب. تختارها العائلات في التطبيق، ثم يعمل كل ما فيها من دون إنترنت.',
  },
  toDownload: { en: 'To download', fr: 'À télécharger', ar: 'للتنزيل' },
  empty: { en: 'The shelf is still empty', fr: 'L’étagère est encore vide', ar: 'الرف ما زال فارغًا' },
  emptyText: { en: 'Five to eight games about one topic make a good box.', fr: 'Cinq à huit jeux sur un même thème font une belle boîte.', ar: 'من خمس إلى ثماني ألعاب حول موضوع واحد تكفي لحزمة جيدة.' },
  orderTitle: { en: 'Order of the boxes', fr: 'Ordre des boîtes', ar: 'ترتيب الحزم' },
  orderText: { en: 'Drag a box to its place. The order is saved at once.', fr: 'Faites glisser une boîte à sa place. L’ordre est enregistré aussitôt.', ar: 'اسحب الحزمة إلى مكانها. يُحفظ الترتيب فورًا.' },
  orderSaved: { en: 'The new order is saved', fr: 'Le nouvel ordre est enregistré', ar: 'حُفظ الترتيب الجديد' },
  onlySeason: { en: 'Only for a season', fr: 'Pour une saison seulement', ar: 'لموسم محدد فقط' },

  // What every app has
  core: { en: 'Zero1 library', fr: 'Bibliothèque Zero1', ar: 'مكتبة زيرو ون' },
  coreShort: { en: 'Every app has it from the start, also without internet.', fr: 'Présente dans chaque application dès le départ, même sans internet.', ar: 'موجودة في كل تطبيق من البداية، حتى من دون إنترنت.' },
  coreText: {
    en: 'This box puts itself together. It is part of every installation, so nobody can delete it.',
    fr: 'Cette boîte se compose toute seule. Elle fait partie de chaque installation, personne ne peut donc la supprimer.',
    ar: 'تتكوّن هذه الحزمة تلقائيًا، وهي جزء من كل تطبيق مثبّت، لذلك لا يمكن حذفها.',
  },
  coreHow: { en: 'How something gets in', fr: 'Comment y ajouter quelque chose', ar: 'كيف يُضاف شيء إليها' },
  coreHow1: { en: 'Set its status to “Ready”.', fr: 'Passez son état à « Prêt ».', ar: 'اجعل حالته "جاهز".' },
  coreHow2: { en: 'Turn on “For everybody”.', fr: 'Activez « Pour tout le monde ».', ar: 'فعّل "للجميع".' },
  coreHow3: { en: 'Publish. It goes out with the next release.', fr: 'Publiez. Il partira avec la prochaine version.', ar: 'انشر. يصدر مع الإصدار القادم.' },
  coreBrings: { en: 'Worlds, categories and themes are always in it, with all their pictures.', fr: 'Les mondes, les catégories et les thèmes y sont toujours, avec toutes leurs images.', ar: 'العوالم والفئات والسمات موجودة فيها دائمًا مع كل صورها.' },
  homelessText: { en: 'These are in no pack, and not for everybody.', fr: 'Ces éléments ne sont ni dans un pack, ni « Pour tout le monde ».', ar: 'هذه العناصر ليست في أي حزمة وليست للجميع.' },
  forEverybody: { en: 'Give it to everybody', fr: 'Donner à tout le monde', ar: 'إتاحته للجميع' },

  // A pack
  preview: { en: 'The box, as the app shows it', fr: 'La boîte, vue dans l’application', ar: 'الحزمة كما يعرضها التطبيق' },
  about: { en: 'Name and description', fr: 'Nom et description', ar: 'الاسم والوصف' },
  nameHint: { en: 'On the farm', fr: 'À la ferme', ar: 'في المزرعة' },
  cover: { en: 'Picture on the box', fr: 'Image sur la boîte', ar: 'الصورة على العلبة' },
  coverHelp: { en: 'Without one, the first picture inside looks out of the window.', fr: 'Sans choix, la première image du pack apparaît à la fenêtre.', ar: 'من دونها تظهر أول صورة من المحتوى في النافذة.' },
  seasonHelp: { en: 'The app offers the box only in this time. Whoever has it keeps it.', fr: 'L’application ne propose la boîte que pendant cette période. Ceux qui l’ont déjà la gardent.', ar: 'لا يعرض التطبيق الحزمة إلا في هذه الفترة، ومن لديه الحزمة يحتفظ بها.' },
  languagesHelp: { en: 'The languages that the box names in the app.', fr: 'Les langues indiquées sur la boîte dans l’application.', ar: 'اللغات المذكورة على العلبة في التطبيق.' },
  content: { en: 'What is inside', fr: 'Contenu', ar: 'المحتوى' },
  pictures: { en: 'Extra pictures', fr: 'Images en plus', ar: 'صور إضافية' },
  picturesText: { en: 'For the games that teachers make. The pictures of the games inside come along by themselves.', fr: 'Pour les jeux que créent les enseignants. Les images des jeux du pack s’ajoutent automatiquement.', ar: 'للألعاب التي يصنعها المعلمون. أما صور ألعاب الحزمة فتأتي تلقائيًا.' },
  addActivities: { en: 'Add activities', fr: 'Ajouter des activités', ar: 'إضافة أنشطة' },
  addLessons: { en: 'Add lessons', fr: 'Ajouter des leçons', ar: 'إضافة دروس' },
  addStories: { en: 'Add stories', fr: 'Ajouter des histoires', ar: 'إضافة قصص' },
  apply: { en: 'Apply', fr: 'Appliquer', ar: 'تطبيق' },
  nothingIn: { en: 'The box is still empty', fr: 'La boîte est encore vide', ar: 'الحزمة ما زالت فارغة' },
  nothingInText: { en: 'Begin with five to eight activities about one topic. An empty box would stop the next release.', fr: 'Commencez par cinq à huit activités sur un même thème. Une boîte vide bloquerait la prochaine version.', ar: 'ابدأ بخمسة إلى ثمانية أنشطة حول موضوع واحد. الحزمة الفارغة توقف الإصدار القادم.' },
  staysOut: { en: 'What is hidden or no longer there does not go into the box.', fr: 'Ce qui est masqué ou n’existe plus n’entre pas dans la boîte.', ar: 'ما هو مخفي أو لم يعد موجودًا لا يدخل الحزمة.' },
  noneThere: { en: 'There are none yet.', fr: 'Il n’y en a pas encore.', ar: 'لا يوجد أي منها بعد.' },
  gone: { en: 'No longer there', fr: 'N’existe plus', ar: 'لم يعد موجودًا' },

  // What comes along
  along: { en: 'Comes along by itself', fr: 'Ajouté automatiquement', ar: 'يأتي تلقائيًا' },
  alongText: { en: 'Everything that the games, lessons and stories need.', fr: 'Tout ce dont les jeux, leçons et histoires ont besoin.', ar: 'كل ما تحتاج إليه الألعاب والدروس والقصص.' },
  alongNothing: { en: 'Nothing yet.', fr: 'Rien pour l’instant.', ar: 'لا شيء بعد.' },
  size: { en: 'Size', fr: 'Taille', ar: 'الحجم' },
  sizeAll: { en: 'Everything in the box', fr: 'Tout le contenu de la boîte', ar: 'كل ما في الحزمة' },
  sizeText: { en: 'Files that every app has already are not downloaded again.', fr: 'Les fichiers déjà présents dans chaque application ne sont pas téléchargés de nouveau.', ar: 'الملفات الموجودة في كل تطبيق لا تُنزَّل من جديد.' },
  counting: { en: 'Counting …', fr: 'Calcul…', ar: 'جارٍ الحساب…' },
});

export const P = {
  problems: definePlural('admin.packs.problems', {
    en: { one: '{count} problem', other: '{count} problems' },
    fr: { one: '{count} problème', other: '{count} problèmes' },
    ar: { zero: 'لا مشكلات', one: 'مشكلة واحدة', two: 'مشكلتان', few: '{count} مشكلات', many: '{count} مشكلة', other: '{count} مشكلة' },
  }),
};
