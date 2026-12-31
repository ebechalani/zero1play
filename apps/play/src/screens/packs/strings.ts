import { definePlural, defineStrings } from '@zero1/i18n';

/** Read by children, too. */
export const K = defineStrings('app.packs', {
  title: { en: 'Zero1 Packs', fr: 'Packs Zero1', ar: 'حُزَمُ زِيرُو وَنْ' },
  ready: { en: 'Ready to play', fr: 'Prêts à jouer', ar: 'جَاهِزَةٌ لِلَّعِب' },
  fresh: { en: 'New packs', fr: 'Nouveaux packs', ar: 'حُزَمٌ جَدِيدَة' },
  play: { en: 'Play', fr: 'Jouer', ar: 'لِنَلْعَبْ' },
  playAll: { en: 'Play everything', fr: 'Jouer à tout', ar: 'لِنَلْعَبْ كُلَّ الْأَلْعَاب' },
  download: { en: 'Download', fr: 'Télécharger', ar: 'تَنْزِيل' },
  update: { en: 'Update', fr: 'Mettre à jour', ar: 'تَحْدِيث' },
  pause: { en: 'Pause', fr: 'Pause', ar: 'إِيقَافٌ مُؤَقَّت' },
  goOn: { en: 'Go on', fr: 'Continuer', ar: 'لِنُتَابِعْ' },
  cancel: { en: 'Stop the download', fr: 'Arrêter le téléchargement', ar: 'إِيقَافُ التَّنْزِيل' },
  gone: { en: 'This pack is not here', fr: 'Ce pack n’est pas là', ar: 'هٰذِهِ الْحُزْمَةُ لَيْسَتْ هُنَا' },

  // The small flag on a box.
  stateReady: { en: 'Ready', fr: 'Prêt', ar: 'جَاهِزَة' },
  stateUpdate: { en: 'Update', fr: 'Mise à jour', ar: 'تَحْدِيث' },
  stateNew: { en: 'New', fr: 'Nouveau', ar: 'جَدِيدَة' },
  stateLoading: { en: 'On its way', fr: 'En route', ar: 'فِي الطَّرِيق' },
  statePaused: { en: 'Waiting', fr: 'En attente', ar: 'فِي الِانْتِظَار' },
  stateTooNew: { en: 'Needs a newer app', fr: 'Application à mettre à jour', ar: 'تَحْتَاجُ إِلَى تَطْبِيقٍ أَحْدَث' },
});

/** Read by grown-ups. */
export const S = defineStrings('app.packs.info', {
  look: { en: 'Look for new packs', fr: 'Chercher de nouveaux packs', ar: 'البحث عن حزم جديدة' },
  fromFile: { en: 'Open a pack from a USB stick', fr: 'Ouvrir un pack depuis une clé USB', ar: 'فتح حزمة من ذاكرة USB' },
  upToDate: { en: 'You have everything there is', fr: 'Vous avez déjà tous les packs', ar: 'لديك كل ما هو متوفر' },
  upToDateText: { en: 'New packs will appear here.', fr: 'Les nouveaux packs apparaîtront ici.', ar: 'ستظهر الحزم الجديدة هنا.' },
  notReached: { en: 'No connection to the library', fr: 'Pas de connexion à la bibliothèque', ar: 'تعذّر الاتصال بالمكتبة' },
  notReachedText: {
    en: 'Everything on your shelf works without the internet. Try again when you are online.',
    fr: 'Tout ce qui est sur votre étagère fonctionne sans internet. Réessayez quand vous serez en ligne.',
    ar: 'كل ما على رفّك يعمل من دون إنترنت. حاول من جديد عند الاتصال.',
  },
  offlineEmpty: { en: 'New packs come with the internet', fr: 'Pour les nouveaux packs, il faut internet', ar: 'تصل الحزم الجديدة عبر الإنترنت' },
  more: { en: 'There are more packs to discover', fr: 'Il y a d’autres packs à découvrir', ar: 'هناك حزم أخرى لاكتشافها' },
  neverLooked: { en: 'See whether there is something new', fr: 'Voyez s’il y a du nouveau', ar: 'هل من جديد؟' },
  noOnline: { en: 'More packs from a USB stick', fr: 'D’autres packs depuis une clé USB', ar: 'مزيد من الحزم من ذاكرة USB' },
  noOnlineText: {
    en: 'This copy of Zero1 Play is not connected to an online library. Packs can be added from files.',
    fr: 'Cette copie de Zero1 Play n’est reliée à aucune bibliothèque en ligne. Vous pouvez ajouter des packs à partir de fichiers.',
    ar: 'هذه النسخة من زيرو ون بلاي غير متصلة بمكتبة على الإنترنت. يمكن إضافة الحزم من ملفات.',
  },
  withNewVersion: {
    en: 'New packs come with a new version of the app.',
    fr: 'Les nouveaux packs arrivent avec une nouvelle version de l’application.',
    ar: 'تصل الحزم الجديدة مع إصدار جديد من التطبيق.',
  },
  lastLooked: { en: 'Last checked: {date}', fr: 'Dernière vérification : {date}', ar: 'آخر تحقق: {date}' },

  downloading: { en: 'Downloading {names}', fr: 'Téléchargement : {names}', ar: 'جارٍ تنزيل {names}' },
  waiting: { en: '{names}: the download waits', fr: '{names} : téléchargement en attente', ar: '{names}: التنزيل في الانتظار' },
  bytesOf: { en: '{done} of {total}', fr: '{done} sur {total}', ar: '{done} من {total}' },
  aPack: { en: 'a pack', fr: 'un pack', ar: 'حزمة' },
  noConnection: { en: 'The download could not start', fr: 'Le téléchargement n’a pas pu commencer', ar: 'تعذّر بدء التنزيل' },

  whatIsNew: { en: 'New in this version', fr: 'Nouveautés de cette version', ar: 'الجديد في هذا الإصدار' },
  tooNew: {
    en: 'This pack needs a newer version of Zero1 Play. Update the app first.',
    fr: 'Ce pack nécessite une version plus récente de Zero1 Play. Mettez d’abord l’application à jour.',
    ar: 'تحتاج هذه الحزمة إلى إصدار أحدث من زيرو ون بلاي. حدّث التطبيق أولًا.',
  },
  takenBack: {
    en: 'This version was taken back on this device before. You can install it again.',
    fr: 'Cette version a déjà été retirée de cet appareil. Vous pouvez la réinstaller.',
    ar: 'سبق أن أُلغي هذا الإصدار على هذا الجهاز. يمكنك تثبيته من جديد.',
  },
  season: { en: 'Only for a season', fr: 'Pour une saison seulement', ar: 'لموسم محدد فقط' },
  manage: { en: 'Copy or remove this pack', fr: 'Copier ou supprimer ce pack', ar: 'نسخ هذه الحزمة أو إزالتها' },
  goneText: {
    en: 'It may have been removed from this device, or it needs a connection to be shown.',
    fr: 'Il a peut-être été supprimé de cet appareil, ou une connexion est nécessaire pour l’afficher.',
    ar: 'ربما أُزيلت من هذا الجهاز، أو يحتاج عرضها إلى اتصال.',
  },
});

export const GAMES = definePlural('app.packs.games', {
  en: { one: '{count} game', other: '{count} games' },
  fr: { one: '{count} jeu', other: '{count} jeux' },
  ar: { zero: 'لا ألعاب', one: 'لعبة واحدة', two: 'لعبتان', few: '{count} ألعاب', many: '{count} لعبة', other: '{count} لعبة' },
});
