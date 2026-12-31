import { definePlural, defineStrings } from '@zero1/i18n';

export const R = defineStrings('admin.releases', {
  about: {
    en: 'Everything marked “Ready” goes out together, to the website, the tablets and the computers.',
    fr: 'Tout ce qui est marqué « Prêt » part ensemble, vers le site, les tablettes et les ordinateurs.',
    ar: 'كل ما حالته "جاهز" يصدر معًا إلى الموقع والأجهزة اللوحية والحواسيب.',
  },
  parts: { en: 'Parts of this page', fr: 'Parties de cette page', ar: 'أقسام هذه الصفحة' },
  next: { en: 'Next release', fr: 'Prochaine version', ar: 'الإصدار القادم' },
  earlier: { en: 'Earlier releases', fr: 'Versions précédentes', ar: 'الإصدارات السابقة' },
  live: { en: 'Live now', fr: 'En ligne', ar: 'منشور الآن' },
  comesNext: { en: 'Comes next', fr: 'À venir', ar: 'القادم' },
  nothingLive: { en: 'Nothing is published yet', fr: 'Rien n’est encore publié', ar: 'لم يُنشر شيء بعد' },
  publish: { en: 'Publish release {number}', fr: 'Publier la version {number}', ar: 'نشر الإصدار {number}' },
  checking: { en: 'Looking at what has changed…', fr: 'Recherche des modifications…', ar: 'جارٍ البحث عن التعديلات…' },
  checkFailed: { en: 'The next release could not be put together', fr: 'La prochaine version n’a pas pu être préparée', ar: 'تعذّر تجهيز الإصدار القادم' },
  mayBeOld: { en: 'This may be out of date.', fr: 'Ces informations ne sont peut-être plus à jour.', ar: 'قد لا تكون هذه أحدث حالة.' },
  lookAgain: { en: 'Look again', fr: 'Actualiser', ar: 'تحديث' },

  // Nothing to publish
  upToDate: { en: 'Everything is out', fr: 'Tout est en ligne', ar: 'كل شيء منشور' },
  upToDateText: {
    en: 'The apps have everything that is ready. As soon as you save something, it waits here for the next release.',
    fr: 'Les applications ont tout ce qui est prêt. Dès que vous enregistrez quelque chose, cela attend ici la prochaine version.',
    ar: 'وصل كل ما هو جاهز إلى التطبيقات. وما تحفظه بعد الآن ينتظر هنا الإصدار القادم.',
  },
  openLibrary: { en: 'Open the library', fr: 'Ouvrir la bibliothèque', ar: 'فتح المكتبة' },

  // Problems
  stops: { en: 'This stops the release', fr: 'Ceci bloque la publication', ar: 'هذا يمنع النشر' },
  stopsText: { en: 'A child would meet it in the app. Repair it, then publish.', fr: 'Les enfants le verraient dans l’application. Corrigez, puis publiez.', ar: 'سيصادفه الأطفال في التطبيق. أصلحه ثم انشر.' },
  look: { en: 'Worth a look', fr: 'À vérifier', ar: 'يستحق المراجعة' },
  lookText: { en: 'You can publish with these.', fr: 'Vous pouvez publier malgré cela.', ar: 'يمكنك النشر رغم ذلك.' },
  usedBy: { en: 'Used by:', fr: 'Utilisé par :', ar: 'مستخدم في:' },
  namelessEn: { en: 'Without an English name', fr: 'Sans nom en anglais', ar: 'بلا اسم بالإنكليزية' },
  namelessFr: { en: 'Without a French name', fr: 'Sans nom en français', ar: 'بلا اسم بالفرنسية' },
  namelessAr: { en: 'Without an Arabic name', fr: 'Sans nom en arabe', ar: 'بلا اسم بالعربية' },
  namelessText: { en: 'Until it has one, the app shows the name in another language.', fr: 'En attendant, l’application affiche le nom dans une autre langue.', ar: 'إلى أن يُضاف الاسم، يعرضه التطبيق بلغة أخرى.' },
  translate: { en: 'Translate', fr: 'Traduire', ar: 'ترجمة' },
  showAllUsers: { en: 'Show everything that needs it', fr: 'Afficher tout ce qui en a besoin', ar: 'عرض كل ما يحتاج إليه' },
  open: { en: 'Open', fr: 'Ouvrir', ar: 'فتح' },
  bringBack: { en: 'Bring back', fr: 'Restaurer', ar: 'استعادة' },
  isBack: { en: '“{name}” is back', fr: '« {name} » est restauré', ar: 'استُعيد "{name}"' },
  isReady: { en: '“{name}” is ready', fr: '« {name} » est prêt', ar: '"{name}" جاهز' },

  // Changes
  changes: { en: 'What changes', fr: 'Ce qui change', ar: 'ما سيتغير' },
  since: { en: 'Since release {number}.', fr: 'Depuis la version {number}.', ar: 'منذ الإصدار {number}.' },
  everythingNew: { en: 'It is the first release, so everything is new.', fr: 'C’est la première version, tout est donc nouveau.', ar: 'هذا أول إصدار، لذلك كل شيء جديد.' },
  added: { en: 'New', fr: 'Nouveau', ar: 'جديد' },
  changed: { en: 'Changed', fr: 'Modifié', ar: 'معدّل' },
  removed: { en: 'Goes away', fr: 'Retiré', ar: 'يُزال' },
  wasDeleted: { en: 'Deleted', fr: 'Supprimé', ar: 'محذوف' },
  isDraft: { en: 'A draft again', fr: 'Redevenu brouillon', ar: 'عاد مسودة' },
  isHidden: { en: 'Hidden', fr: 'Masqué', ar: 'مخفي' },
  inNoPack: { en: 'In no pack any more', fr: 'Plus dans aucun pack', ar: 'لم يعد في أي حزمة' },
  showLess: { en: 'Show less', fr: 'Afficher moins', ar: 'عرض أقل' },
  staysTitle: { en: 'Stays here for now', fr: 'Reste ici pour l’instant', ar: 'يبقى هنا في الوقت الحالي' },
  staysText: { en: 'This is not part of the next release.', fr: 'Ceci ne fait pas partie de la prochaine version.', ar: 'هذا ليس جزءًا من الإصدار القادم.' },
  draftsText: { en: 'Set their status to “Ready” when they are finished.', fr: 'Passez leur état à « Prêt » quand ils sont terminés.', ar: 'غيّر حالتها إلى "جاهز" عندما تكتمل.' },
  homeless: { en: 'Ready, but in no pack', fr: 'Prêt, mais dans aucun pack', ar: 'جاهز، لكنه ليس في أي حزمة' },
  homelessText: {
    en: 'Nobody gets these. Switch on “For everybody”, or add them to a pack.',
    fr: 'Personne ne les reçoit. Activez « Pour tout le monde » ou ajoutez-les à un pack.',
    ar: 'لا تصل هذه العناصر إلى أحد. فعّل "للجميع" أو أضفها إلى حزمة.',
  },

  // Packs
  packs: { en: 'What the apps download', fr: 'Ce que les applications téléchargent', ar: 'ما تنزّله التطبيقات' },
  packsText: { en: 'Only what a device does not have yet.', fr: 'Uniquement ce que l’appareil n’a pas encore.', ar: 'فقط ما ليس على الجهاز بعد.' },
  packNew: { en: 'New pack', fr: 'Nouveau pack', ar: 'حزمة جديدة' },
  packUpdated: { en: 'Version {from} becomes {to}', fr: 'La version {from} devient {to}', ar: 'النسخة {from} تصبح {to}' },
  packRemoved: { en: 'No longer offered. Devices that have it keep it.', fr: 'N’est plus proposé. Les appareils qui l’ont le gardent.', ar: 'لم تعد تُعرض. الأجهزة التي لديها الحزمة تحتفظ بها.' },

  // Trying it
  tryTitle: { en: 'Try it in the app', fr: 'Essayer dans l’application', ar: 'تجربته في التطبيق' },
  tryText: {
    en: 'The app opens in a new tab and shows the next release. Only you see it, and nothing you play is saved.',
    fr: 'L’application s’ouvre dans un nouvel onglet et montre la prochaine version. Personne d’autre ne la voit, et rien de ce que vous jouez n’est enregistré.',
    ar: 'يفتح التطبيق في علامة تبويب جديدة ويعرض الإصدار القادم. لا يراه أحد غيرك، ولا يُحفظ شيء مما تلعبه.',
  },
  tryDrafts: { en: 'Drafts are not in it, only what is ready.', fr: 'Les brouillons n’y sont pas, seulement ce qui est prêt.', ar: 'المسودات ليست فيه، بل ما هو جاهز فقط.' },
  tryStart: { en: 'The new things appear a moment after the start.', fr: 'Les nouveautés apparaissent un instant après le démarrage.', ar: 'تظهر العناصر الجديدة بعد لحظات من بدء التشغيل.' },
  tryPacks: { en: 'Packs wait on the page of the packs, as for everybody.', fr: 'Les packs attendent sur la page des packs, comme pour tout le monde.', ar: 'الحزم تنتظر في صفحة الحزم، كما لدى الجميع.' },
  tryOpen: { en: 'Open the app', fr: 'Ouvrir l’application', ar: 'فتح التطبيق' },
  tryAgain: { en: 'Open it again', fr: 'Rouvrir', ar: 'فتحه مرة أخرى' },
  tryNewest: { en: 'Open with the newest changes', fr: 'Ouvrir avec les dernières modifications', ar: 'فتح مع أحدث التعديلات' },
  tryReady: { en: 'This address works until {when}.', fr: 'Fin de validité de l’adresse : {when}.', ar: 'يعمل هذا العنوان حتى {when}.' },
  tryOld: { en: 'Something has changed since you opened it.', fr: 'Quelque chose a changé depuis que vous l’avez ouverte.', ar: 'تغيّر شيء منذ أن فتحته.' },
  tryCopy: { en: 'Copy the address', fr: 'Copier l’adresse', ar: 'نسخ العنوان' },
  tryCopied: { en: 'The address is copied', fr: 'L’adresse est copiée', ar: 'نُسخ العنوان' },
  tryCopyFailed: { en: 'The address could not be copied', fr: 'L’adresse n’a pas pu être copiée', ar: 'تعذّر نسخ العنوان' },
  tryPreparing: { en: 'The next release is being prepared…', fr: 'La prochaine version se prépare…', ar: 'يجري تجهيز الإصدار القادم…' },
  tryBlocked: { en: 'First repair what stops the release.', fr: 'Corrigez d’abord ce qui bloque la publication.', ar: 'أصلح أولًا ما يمنع النشر.' },
  tryNoAddress: {
    en: 'The portal does not know the address of the app yet. It belongs in VITE_PLAY_URL when the portal is built.',
    fr: 'Le portail ne connaît pas encore l’adresse de l’application. Elle se règle avec VITE_PLAY_URL à la compilation du portail.',
    ar: 'لا تعرف البوابة عنوان التطبيق بعد. يُضبط في VITE_PLAY_URL عند بناء البوابة.',
  },

  // Words
  words: { en: 'What people read', fr: 'Ce que les gens liront', ar: 'ما يقرؤه الناس' },
  wordsText: { en: 'Written for you from the changes. Make it yours if you like.', fr: 'Rédigé pour vous à partir des modifications. Adaptez-le si vous voulez.', ar: 'كُتب لك انطلاقًا من التعديلات. غيّره كما تشاء.' },
  title: { en: 'Title', fr: 'Titre', ar: 'العنوان' },
  titleHelp: { en: 'For children, under “New adventures are available!”', fr: 'Pour les enfants, sous « De nouvelles aventures sont disponibles ! »', ar: 'للأطفال، تحت "مغامرات جديدة في انتظارنا!"' },
  notes: { en: 'Notes', fr: 'Notes', ar: 'ملاحظات' },
  notesHelp: { en: 'For grown-ups, beside a pack that has an update.', fr: 'Pour les adultes, à côté d’un pack qui a une mise à jour.', ar: 'للكبار، بجانب الحزمة التي لها تحديث.' },
  suggest: { en: 'Write it again', fr: 'Réécrire', ar: 'كتابته من جديد' },
  asInApp: { en: 'As in the app', fr: 'Comme dans l’application', ar: 'كما في التطبيق' },

  // Publishing
  ask: { en: 'Publish release {number}?', fr: 'Publier la version {number} ?', ar: 'نشر الإصدار {number}؟' },
  askText: {
    en: 'It reaches everybody. The website takes it at the next start, tablets and computers ask a grown-up first.',
    fr: 'Elle arrive chez tout le monde : sur le site au prochain démarrage, sur les tablettes et les ordinateurs après l’accord d’un adulte.',
    ar: 'يصل إلى الجميع: على الموقع عند التشغيل التالي، وعلى الأجهزة اللوحية والحواسيب بعد موافقة أحد الكبار.',
  },
  askWarnings: { en: 'Some things are still worth a look. They do not stop you.', fr: 'Certains points restent à vérifier. Ils ne vous empêchent pas de publier.', ar: 'بعض الأمور تستحق المراجعة، لكنها لا تمنع النشر.' },
  askUntitled: { en: 'The title is empty. Children will only read that there is something new.', fr: 'Le titre est vide. Les enfants liront seulement qu’il y a du nouveau.', ar: 'العنوان فارغ. سيقرأ الأطفال فقط أن هناك جديدًا.' },
  publishNow: { en: 'Publish now', fr: 'Publier maintenant', ar: 'النشر الآن' },
  notYet: { en: 'Not yet', fr: 'Pas encore', ar: 'ليس بعد' },
  stepChecking: { en: 'Looking once more', fr: 'Dernière vérification', ar: 'مراجعة أخيرة' },
  stepPublishing: { en: 'Publishing', fr: 'Publication', ar: 'النشر' },
  stepArriving: { en: 'Asking as an app would', fr: 'Vérification, comme le ferait l’application', ar: 'التحقق كما يفعل التطبيق' },
  stayHere: { en: 'Please leave this page open.', fr: 'Laissez cette page ouverte.', ar: 'اترك هذه الصفحة مفتوحة.' },
  isOut: { en: 'Release {number} is out', fr: 'La version {number} est en ligne', ar: 'صدر الإصدار {number}' },
  isOutText: { en: 'Every app gets it from now on.', fr: 'Toutes les applications la reçoivent dès maintenant.', ar: 'تحصل عليه كل التطبيقات من الآن.' },
  isOutSoon: {
    en: 'It is saved, but the apps do not see it yet. That can take a few minutes. If it stays like this, publish once more.',
    fr: 'Elle est enregistrée, mais les applications ne la voient pas encore. Cela peut prendre quelques minutes. Si rien ne change, publiez de nouveau.',
    ar: 'حُفظ الإصدار، لكن التطبيقات لا تراه بعد. قد يستغرق ذلك بضع دقائق. إن بقي الأمر كذلك فانشر مرة أخرى.',
  },
  isOutUnseen: {
    en: 'It is saved. Whether the apps see it already could not be checked, because the content server did not answer. Have a look in the app later.',
    fr: 'Elle est enregistrée. Impossible de vérifier si les applications la voient déjà : le serveur de contenu n’a pas répondu. Regardez plus tard dans l’application.',
    ar: 'حُفظ الإصدار، لكن تعذّر التحقق من وصوله إلى التطبيقات لأن خادم المحتوى لم يُجب. افتح التطبيق لاحقًا وتأكد.',
  },
  isBackOut: { en: 'It brings back the content of release {number}.', fr: 'Elle rétablit le contenu de la version {number}.', ar: 'يعيد محتوى الإصدار {number}.' },
  seeInApp: { en: 'See it in the app', fr: 'Voir dans l’application', ar: 'عرضه في التطبيق' },
  done: { en: 'Done', fr: 'Terminé', ar: 'تم' },
  hasChanged: { en: 'Something is different now', fr: 'Quelque chose a changé', ar: 'تغيّر شيء ما' },
  hasChangedText: {
    en: 'Nothing was published. While you were reading, {names} saved something. The page shows it now.',
    fr: 'Rien n’a été publié. Pendant votre lecture, des modifications ont été enregistrées par {names}. La page les affiche maintenant.',
    ar: 'لم يُنشر شيء، لأن تعديلات أخرى حُفظت أثناء قراءتك ({names}). الصفحة تعرضها الآن.',
  },
  hasChangedAnon: {
    en: 'Nothing was published, because the library is not as you saw it any more. The page shows the newest state now.',
    fr: 'Rien n’a été publié, car la bibliothèque n’est plus telle que vous l’avez vue. La page affiche maintenant le dernier état.',
    ar: 'لم يُنشر شيء، لأن المكتبة لم تعد كما رأيتها. الصفحة تعرض الآن أحدث حالة.',
  },
  showMe: { en: 'Show me', fr: 'Voir', ar: 'عرض' },
  wasFaster: { en: '{who} has just published', fr: '{who} vient de publier', ar: 'نُشر إصدار قبل لحظات ({who})' },
  wasFasterText: {
    en: 'Release {number} went out a moment before yours, so yours was not published. The page shows what is left to publish.',
    fr: 'La version {number} est partie juste avant la vôtre, qui n’a donc pas été publiée. La page montre ce qu’il reste à publier.',
    ar: 'صدر الإصدار {number} قبل إصدارك بلحظات، لذلك لم يُنشر إصدارك. الصفحة تعرض ما بقي للنشر.',
  },
  failed: { en: 'It was not published', fr: 'La publication n’a pas abouti', ar: 'لم يُنشر' },
  failedText: { en: 'The apps keep what they have. Nothing here is lost.', fr: 'Les applications gardent ce qu’elles ont. Rien n’est perdu ici.', ar: 'تحتفظ التطبيقات بما لديها. ولم يضع شيء هنا.' },
  unknown: { en: 'We cannot tell yet whether it is out', fr: 'Impossible de savoir pour l’instant si c’est publié', ar: 'لا نعرف بعد هل صدر أم لا' },
  unknownText: {
    en: 'The connection broke while the release was on its way. Check the connection, then look again before you publish a second time.',
    fr: 'La connexion a été coupée pendant la publication. Vérifiez la connexion, puis actualisez avant de publier une seconde fois.',
    ar: 'انقطع الاتصال أثناء النشر. تحقق من الاتصال، ثم انظر من جديد قبل أن تنشر مرة ثانية.',
  },
  notOut: { en: 'Release {number} is not out. You can publish it now.', fr: 'La version {number} n’est pas en ligne. Vous pouvez la publier maintenant.', ar: 'لم يصدر الإصدار {number}. يمكنك نشره الآن.' },

  // Earlier releases
  noneYet: { en: 'No release yet', fr: 'Aucune version pour l’instant', ar: 'لا إصدارات بعد' },
  noneYetText: { en: 'Every release you publish stays here, so there is always a way back.', fr: 'Chaque version publiée reste ici : un retour est toujours possible.', ar: 'كل إصدار تنشره يبقى هنا، فطريق العودة موجود دائمًا.' },
  untitled: { en: 'Without a title', fr: 'Sans titre', ar: 'بلا عنوان' },
  restoredFrom: { en: 'Content of release {number}', fr: 'Contenu de la version {number}', ar: 'محتوى الإصدار {number}' },
  whatIsInside: { en: 'What is inside', fr: 'Ce qu’elle contient', ar: 'ما بداخله' },
  goBack: { en: 'Go back to this one', fr: 'Revenir à cette version', ar: 'العودة إلى هذا الإصدار' },
  goBackAsk: { en: 'Go back to release {number}?', fr: 'Revenir à la version {number} ?', ar: 'العودة إلى الإصدار {number}؟' },
  goBackNow: { en: 'Go back', fr: 'Revenir à cette version', ar: 'العودة' },
  goBackApps: {
    en: 'In the apps: the content of release {number} goes out again, as release {next}. Devices take it like any update. What children have made and earned stays.',
    fr: 'Dans les applications : le contenu de la version {number} repart, sous le numéro\u00A0{next}. Les appareils le reçoivent comme une mise à jour. Ce que les enfants ont fait et gagné reste.',
    ar: 'في التطبيقات: يصدر محتوى الإصدار {number} من جديد، برقم {next}. تأخذه الأجهزة كأي تحديث. ويبقى كل ما صنعه الأطفال وكسبوه.',
  },
  goBackHere: {
    en: 'Here in the portal: nothing changes. Your drafts and everything you have saved since then stay as they are, and wait for the next release.',
    fr: 'Ici, dans le portail : rien ne change. Vos brouillons et tout ce que vous avez enregistré depuis restent tels quels et attendent la prochaine version.',
    ar: 'هنا في البوابة: لا يتغير شيء. مسوداتك وكل ما حفظته منذ ذلك الحين تبقى كما هي وتنتظر الإصدار القادم.',
  },
  goBackWarning: {
    en: 'So repair what was wrong before you publish again.',
    fr: 'Corrigez donc le problème avant de publier de nouveau.',
    ar: 'لذلك أصلح الخطأ قبل أن تنشر من جديد.',
  },
});

export const RP = {
  changes: definePlural('admin.releases.changes', {
    en: { one: '{count} change', other: '{count} changes' },
    fr: { one: '{count} modification', other: '{count} modifications' },
    ar: { zero: 'لا تعديلات', one: 'تعديل واحد', two: 'تعديلان', few: '{count} تعديلات', many: '{count} تعديلًا', other: '{count} تعديل' },
  }),
  // What happens to the items of one kind
  added: definePlural('admin.releases.count-added', {
    en: { one: '{count} new', other: '{count} new' },
    fr: { one: '{count} ajout', other: '{count} ajouts' },
    ar: { one: 'إضافة واحدة', two: 'إضافتان', few: '{count} إضافات', many: '{count} إضافة', other: '{count} إضافة' },
  }),
  changed: definePlural('admin.releases.count-changed', {
    en: { one: '{count} changed', other: '{count} changed' },
    fr: { one: '{count} modification', other: '{count} modifications' },
    ar: { one: 'تعديل واحد', two: 'تعديلان', few: '{count} تعديلات', many: '{count} تعديلًا', other: '{count} تعديل' },
  }),
  removed: definePlural('admin.releases.count-removed', {
    en: { one: '{count} goes away', other: '{count} go away' },
    fr: { one: '{count} retrait', other: '{count} retraits' },
    ar: { one: 'إزالة واحدة', two: 'إزالتان', few: '{count} إزالات', many: '{count} إزالة', other: '{count} إزالة' },
  }),
  drafts: definePlural('admin.releases.drafts', {
    en: { one: '{count} draft', other: '{count} drafts' },
    fr: { one: '{count} brouillon', other: '{count} brouillons' },
    ar: { zero: 'لا مسودات', one: 'مسودة واحدة', two: 'مسودتان', few: '{count} مسودات', many: '{count} مسودة', other: '{count} مسودة' },
  }),
  unchangedPacks: definePlural('admin.releases.unchanged-packs', {
    en: { one: '{count} pack stays as it is', other: '{count} packs stay as they are' },
    fr: { one: '{count} pack ne change pas', other: '{count} packs ne changent pas' },
    ar: { one: 'حزمة واحدة تبقى كما هي', two: 'حزمتان تبقيان كما هما', few: '{count} حزم تبقى كما هي', many: '{count} حزمة تبقى كما هي', other: '{count} حزمة تبقى كما هي' },
  }),
  ready: definePlural('admin.releases.ready', {
    en: { one: '{count} thing is ready', other: '{count} things are ready' },
    fr: { one: '{count} élément est prêt', other: '{count} éléments sont prêts' },
    ar: { one: 'عنصر واحد جاهز', two: 'عنصران جاهزان', few: '{count} عناصر جاهزة', many: '{count} عنصرًا جاهزًا', other: '{count} عنصر جاهز' },
  }),
  makeReady: definePlural('admin.releases.make-ready', {
    en: { one: 'Mark as ready', other: 'Mark {count} as ready' },
    fr: { one: 'Marquer comme prêt', other: 'Marquer {count} éléments comme prêts' },
    ar: { one: 'وضع علامة "جاهز"', two: 'وضع علامة "جاهز" على عنصرين', few: 'وضع علامة "جاهز" على {count} عناصر', many: 'وضع علامة "جاهز" على {count} عنصرًا', other: 'وضع علامة "جاهز" على {count} عنصر' },
  }),
  draftNeeded: definePlural('admin.releases.draft-needed', {
    en: { one: 'It is still a draft, but one thing needs it:', other: 'It is still a draft, but {count} things need it:' },
    fr: { one: 'C’est encore un brouillon, mais un élément en a besoin :', other: 'C’est encore un brouillon, mais {count} éléments en ont besoin :' },
    ar: { one: 'ما زال مسودة، لكن عنصرًا واحدًا يحتاج إليه:', two: 'ما زال مسودة، لكن عنصرين يحتاجان إليه:', few: 'ما زال مسودة، لكن {count} عناصر تحتاج إليه:', many: 'ما زال مسودة، لكن {count} عنصرًا يحتاج إليه:', other: 'ما زال مسودة، لكن {count} عنصر يحتاج إليه:' },
  }),
  deletedNeeded: definePlural('admin.releases.deleted-needed', {
    en: { one: 'It was deleted, but one thing needs it:', other: 'It was deleted, but {count} things need it:' },
    fr: { one: 'Supprimé, mais un élément en a besoin :', other: 'Supprimé, mais {count} éléments en ont besoin :' },
    ar: { one: 'حُذف، لكن عنصرًا واحدًا يحتاج إليه:', two: 'حُذف، لكن عنصرين يحتاجان إليه:', few: 'حُذف، لكن {count} عناصر تحتاج إليه:', many: 'حُذف، لكن {count} عنصرًا يحتاج إليه:', other: 'حُذف، لكن {count} عنصر يحتاج إليه:' },
  }),
  showAll: definePlural('admin.releases.show-all', {
    en: { one: 'Show {count} more', other: 'Show {count} more' },
    fr: { one: 'Afficher {count} de plus', other: 'Afficher {count} de plus' },
    ar: { one: 'عرض عنصر آخر', two: 'عرض عنصرين آخرين', few: 'عرض {count} عناصر أخرى', many: 'عرض {count} عنصرًا آخر', other: 'عرض {count} عنصر آخر' },
  }),
};

/** The words of the app around the title, for showing how it will look there. */
export const APP = defineStrings('admin.releases.app', {
  newAdventures: { en: 'New adventures are available!', fr: 'De nouvelles aventures sont disponibles !', ar: 'مُغَامَرَاتٌ جَدِيدَةٌ فِي انْتِظَارِنَا!' },
});
