import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.starter', {
  title: { en: 'Start with the Zero1 collection', fr: 'Commencez avec la collection Zero1', ar: 'ابدأ بمجموعة زيرو ون' },
  text: {
    en: 'Your library is still empty. This collection fills it with pictures, games, lessons and worlds in English, French and Arabic. Everything is yours to change.',
    fr: 'Votre bibliothèque est encore vide. Cette collection la remplit d’images, de jeux, de leçons et de mondes en anglais, français et arabe. Vous pouvez tout modifier.',
    ar: 'مكتبتك ما زالت فارغة. تملؤها هذه المجموعة بالصور والألعاب والدروس والعوالم بالإنكليزية والفرنسية والعربية. ويمكنك تعديل كل شيء.',
  },
  add: { en: 'Add the collection', fr: 'Ajouter la collection', ar: 'إضافة المجموعة' },
  ownWay: { en: 'Or start with your own pictures', fr: 'Ou commencer avec vos propres images', ar: 'أو ابدأ بصورك الخاصة' },
  size: { en: '{size} to upload', fr: '{size} à envoyer', ar: 'حجم الرفع: {size}' },
  none: { en: 'Your library is empty', fr: 'Votre bibliothèque est vide', ar: 'مكتبتك فارغة' },
  noneText: {
    en: 'The Zero1 collection does not come with this copy of the portal. Add your own pictures, or build the portal again after “node tools/collection.ts”.',
    fr: 'La collection Zero1 n’est pas fournie avec cette copie du portail. Ajoutez vos propres images, ou recompilez le portail après « node tools/collection.ts ».',
    ar: 'مجموعة زيرو ون غير مرفقة مع هذه النسخة من البوابة. أضف صورك الخاصة، أو أعد بناء البوابة بعد تشغيل "node tools/collection.ts".',
  },
  openLibrary: { en: 'Open the library', fr: 'Ouvrir la bibliothèque', ar: 'فتح المكتبة' },
  lookAgain: { en: 'Try again', fr: 'Réessayer', ar: 'إعادة المحاولة' },
  lookFailed: { en: 'The Zero1 collection could not be read', fr: 'La collection Zero1 n’a pas pu être lue', ar: 'تعذّرت قراءة مجموعة زيرو ون' },

  moreTitle: { en: 'New in the Zero1 collection', fr: 'Du nouveau dans la collection Zero1', ar: 'جديد في مجموعة زيرو ون' },
  moreText: {
    en: 'Not in your library yet: {what}. Nothing you have changed or deleted is touched.',
    fr: 'Pas encore dans votre bibliothèque : {what}. Rien de ce que vous avez modifié ou supprimé n’est touché.',
    ar: 'عناصر ليست في مكتبتك بعد: {what}. لن يُمَس شيء مما عدّلته أو حذفته.',
  },
  addMissing: { en: 'Add them', fr: 'Les ajouter', ar: 'إضافتها' },
  notNow: { en: 'Not now', fr: 'Pas maintenant', ar: 'ليس الآن' },
  goOnTitle: { en: 'The collection is not complete yet', fr: 'La collection n’est pas encore complète', ar: 'المجموعة لم تكتمل بعد' },
  goOnText: { en: 'Go on whenever you like. It continues where it stopped.', fr: 'Reprenez quand vous voulez. L’ajout continue là où il s’est arrêté.', ar: 'تابع متى شئت، وستكتمل من حيث توقفت.' },
  goOn: { en: 'Go on', fr: 'Continuer', ar: 'متابعة' },

  running: { en: 'The collection is moving in', fr: 'La collection s’installe', ar: 'المجموعة في طريقها إلى مكتبتك' },
  runningText: { en: 'You can look around in the meantime. Only keep this window open.', fr: 'Vous pouvez continuer à naviguer. Gardez seulement cette fenêtre ouverte.', ar: 'يمكنك التصفح في هذه الأثناء، لكن اترك هذه النافذة مفتوحة.' },
  progressLabel: { en: 'Pictures, games and everything around them', fr: 'Images, jeux et tout ce qui va avec', ar: 'الصور والألعاب وكل ما يتعلق بها' },
  progress: { en: '{done} of {all}', fr: '{done} sur {all}', ar: '{done} من {all}' },
  stop: { en: 'Pause', fr: 'Mettre en pause', ar: 'إيقاف مؤقت' },
  stopping: { en: 'Finishing the last ones …', fr: 'Derniers éléments en cours…', ar: 'جارٍ إنهاء آخر العناصر…' },

  ready: { en: 'Your library is ready', fr: 'Votre bibliothèque est prête', ar: 'مكتبتك جاهزة' },
  readyText: { en: 'Look around, change what you like, and publish the first release when you are happy with it.', fr: 'Parcourez-la, modifiez ce que vous voulez, puis publiez la première version quand elle vous plaît.', ar: 'تصفحها، وعدّل ما تشاء، ثم انشر الإصدار الأول عندما ترضى عنها.' },
  lookAround: { en: 'Look around', fr: 'Parcourir', ar: 'تصفح المكتبة' },
  firstRelease: { en: 'Look at the next release', fr: 'Voir la prochaine version', ar: 'عرض الإصدار القادم' },
  close: { en: 'Close', fr: 'Fermer', ar: 'إغلاق' },
});

export const P = {
  things: definePlural('admin.starter.things', {
    en: { one: '{count} thing', other: '{count} things' },
    fr: { one: '{count} élément', other: '{count} éléments' },
    ar: { zero: 'لا شيء', one: 'عنصر واحد', two: 'عنصران', few: '{count} عناصر', many: '{count} عنصرًا', other: '{count} عنصر' },
  }),
};
