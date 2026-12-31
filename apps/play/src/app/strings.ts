import { definePlural, defineStrings } from '@zero1/i18n';

/** Seen by children. Arabic is fully vowelled. */
export const K = defineStrings('app.kids', {
  goHome: { en: 'Go home', fr: 'Retour à l’accueil', ar: 'إِلَى الشَّاشَةِ الرَّئِيسِيَّة' },
  back: { en: 'Back', fr: 'Retour', ar: 'رُجُوع' },
  oops: { en: 'Oops, a knot!', fr: 'Oups, un nœud !', ar: 'أُوه، عُقْدَة!' },
  oopsText: { en: 'Something got tangled here. Let us start again from home.', fr: 'Quelque chose s’est emmêlé ici. Repartons de l’accueil.', ar: 'تَشَابَكَتِ الْخُيُوطُ هُنَا. لِنَبْدَأْ مِنْ جَدِيدٍ مِنَ الشَّاشَةِ الرَّئِيسِيَّة.' },
  notHere: { en: 'This part is not here yet', fr: 'Cette partie n’est pas encore là', ar: 'لَمْ يَصِلْ هٰذَا الْجُزْءُ بَعْد' },
  notHereText: { en: 'It comes through the internet. Let us try again!', fr: 'Elle arrive par internet. On réessaie !', ar: 'سَيَصِلُ عَبْرَ الْإِنْتِرْنِت. لِنُحَاوِلْ مَرَّةً أُخْرَى!' },
  tryAgain: { en: 'Try again', fr: 'Réessayer', ar: 'لِنُحَاوِلْ مَرَّةً أُخْرَى' },
  newAdventures: { en: 'New adventures are available!', fr: 'De nouvelles aventures sont disponibles !', ar: 'مُغَامَرَاتٌ جَدِيدَةٌ فِي انْتِظَارِنَا!' },
  downloadNow: { en: 'Download now', fr: 'Télécharger', ar: 'اَلتَّنْزِيلُ الْآن' },
  later: { en: 'Later', fr: 'Plus tard', ar: 'لَاحِقًا' },
  seeNew: { en: 'See what is new', fr: 'Voir les nouveautés', ar: 'لِنَرَ الْجَدِيد' },
  playNew: { en: 'Let us play!', fr: 'On joue !', ar: 'لِنَلْعَبْ!' },
  onTheWay: { en: 'New adventures are on their way', fr: 'De nouvelles aventures arrivent', ar: 'مُغَامَرَاتٌ جَدِيدَةٌ فِي الطَّرِيقِ إِلَيْنَا' },
  arrived: { en: 'New adventures have arrived!', fr: 'De nouvelles aventures sont arrivées !', ar: 'وَصَلَتْ مُغَامَرَاتٌ جَدِيدَة!' },
  updateReady: { en: 'An update of the games is ready', fr: 'Une mise à jour des jeux est prête', ar: 'تَحْدِيثُ الْأَلْعَابِ جَاهِز' },
  upToDate: { en: 'Everything is up to date', fr: 'Tout est à jour', ar: 'كُلُّ شَيْءٍ مُحَدَّث' },
  appReady: { en: 'A fresh version of Zero1 Play is ready.', fr: 'Une nouvelle version de Zero1 Play est prête.', ar: 'نُسْخَةٌ جَدِيدَةٌ مِنْ زِيرُو وَنْ بْلَايْ جَاهِزَة.' },
  restart: { en: 'Restart now', fr: 'Redémarrer', ar: 'إِعَادَةُ التَّشْغِيل' },
});

/** Seen by grown-ups. */
export const S = defineStrings('app', {
  preview: { en: 'Preview', fr: 'Aperçu', ar: 'معاينة' },
  previewText: { en: 'This is the next release, not published yet. Nothing is saved.', fr: 'Voici la prochaine version, pas encore publiée. Rien n’est enregistré.', ar: 'هذا هو الإصدار القادم، ولم يُنشر بعد. لا يُحفظ شيء.' },
  notDurable: {
    en: 'This browser window does not keep anything. Progress and activities are gone when you close it.',
    fr: 'Cette fenêtre ne conserve rien. La progression et les activités disparaîtront quand vous la fermerez.',
    ar: 'هذه النافذة لا تحفظ شيئًا. سيختفي التقدم والأنشطة عند إغلاقها.',
  },
  bootFailed: { en: 'Zero1 Play could not start', fr: 'Zero1 Play n’a pas pu démarrer', ar: 'تعذّر تشغيل زيرو ون بلاي' },
  bootFailedText: {
    en: 'The storage of this device could not be opened. Close other windows of the app and try again.',
    fr: 'Le stockage de cet appareil n’a pas pu être ouvert. Fermez les autres fenêtres de l’application et réessayez.',
    ar: 'تعذّر فتح مساحة التخزين على هذا الجهاز. أغلق نوافذ التطبيق الأخرى وحاول من جديد.',
  },
  tryAgain: { en: 'Try again', fr: 'Réessayer', ar: 'إعادة المحاولة' },
  details: { en: 'Technical details', fr: 'Détails techniques', ar: 'التفاصيل التقنية' },

  forGrownUps: { en: 'For grown-ups', fr: 'Pour les adultes', ar: 'للكبار' },
  enterCode: { en: 'Enter your 4-digit code', fr: 'Saisissez votre code à 4 chiffres', ar: 'أدخل رمزك المكوّن من 4 أرقام' },
  codeProgress: { en: '{n} of 4 digits entered', fr: 'Chiffres saisis : {n} sur 4', ar: 'أُدخل {n} من 4 أرقام' },
  deleteDigit: { en: 'Delete the last digit', fr: 'Effacer le dernier chiffre', ar: 'حذف الرقم الأخير' },
  wrongCode: { en: 'That is not the code. Please try again.', fr: 'Ce n’est pas le bon code. Réessayez.', ar: 'الرمز غير صحيح. حاول من جديد.' },
  forgotCode: { en: 'I forgot the code', fr: 'J’ai oublié le code', ar: 'نسيت الرمز' },
  forgotText: {
    en: 'Answer this and the code is removed. You can choose a new one in the settings.',
    fr: 'Répondez à cette question et le code sera supprimé. Vous pourrez en choisir un nouveau dans les réglages.',
    ar: 'أجب عن هذا السؤال ليُحذف الرمز. يمكنك اختيار رمز جديد في الإعدادات.',
  },
  howMuch: { en: 'How much is {a} × {b}?', fr: 'Combien font {a} × {b} ?', ar: 'كم يساوي {a} × {b}؟' },
  answer: { en: 'Answer', fr: 'Réponse', ar: 'الإجابة' },
  notRight: { en: 'That is not right. Here is another one.', fr: 'Ce n’est pas ça. Voici une autre question.', ar: 'الإجابة غير صحيحة. إليك سؤالًا آخر.' },
  removeCode: { en: 'Remove the code', fr: 'Supprimer le code', ar: 'حذف الرمز' },
  codeRemoved: { en: 'The code is removed', fr: 'Le code est supprimé', ar: 'حُذف الرمز' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },

  downloadFailed: { en: 'The download stopped', fr: 'Le téléchargement s’est arrêté', ar: 'توقف التنزيل' },
  downloadFailedText: {
    en: 'Everything on this device still works. The app goes on with the download when you are online.',
    fr: 'Tout ce qui est installé fonctionne toujours. Le téléchargement reprendra quand vous serez en ligne.',
    ar: 'كل ما على هذا الجهاز ما زال يعمل. سيُستأنف التنزيل عند الاتصال بالإنترنت.',
  },
});

export const NEW_PICTURES = definePlural('app.new-pictures', {
  en: { one: '{count} new picture for your own games', other: '{count} new pictures for your own games' },
  fr: { one: '{count} nouvelle image pour vos propres jeux', other: '{count} nouvelles images pour vos propres jeux' },
  ar: { zero: 'لا صور جديدة', one: 'صورة جديدة لألعابك', two: 'صورتان جديدتان لألعابك', few: '{count} صور جديدة لألعابك', many: '{count} صورة جديدة لألعابك', other: '{count} صورة جديدة لألعابك' },
});

export const WAIT = definePlural('app.wait', {
  en: { one: 'Too many tries. Please wait {count} second.', other: 'Too many tries. Please wait {count} seconds.' },
  fr: { one: 'Trop d’essais. Patientez {count} seconde.', other: 'Trop d’essais. Patientez {count} secondes.' },
  ar: { zero: 'محاولات كثيرة. انتظر قليلًا.', one: 'محاولات كثيرة. انتظر ثانية واحدة.', two: 'محاولات كثيرة. انتظر ثانيتين.', few: 'محاولات كثيرة. انتظر {count} ثوانٍ.', many: 'محاولات كثيرة. انتظر {count} ثانية.', other: 'محاولات كثيرة. انتظر {count} ثانية.' },
});
