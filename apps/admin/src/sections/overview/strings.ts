import { definePlural, defineStrings } from '@zero1/i18n';

export const O = defineStrings('admin.overview', {
  morning: { en: 'Good morning, {name}', fr: 'Bonjour {name}', ar: 'صباح الخير يا {name}' },
  afternoon: { en: 'Good afternoon, {name}', fr: 'Bonjour {name}', ar: 'مساء الخير يا {name}' },
  evening: { en: 'Good evening, {name}', fr: 'Bonsoir {name}', ar: 'مساء الخير يا {name}' },
  makeActivity: { en: 'Make an activity', fr: 'Créer une activité', ar: 'إنشاء نشاط' },
  seeApp: { en: 'Open the app', fr: 'Ouvrir l’application', ar: 'فتح التطبيق' },
  allOut: { en: 'The apps have everything that is ready.', fr: 'Les applications ont tout ce qui est prêt.', ar: 'وصل كل ما هو جاهز إلى التطبيقات.' },
  nothingOut: { en: 'Nothing is published yet. The first release brings your library to the children.', fr: 'Rien n’est encore publié. La première version apportera votre bibliothèque aux enfants.', ar: 'لم يُنشر شيء بعد. الإصدار الأول يوصل مكتبتك إلى الأطفال.' },

  unfinished: { en: 'Not finished yet', fr: 'Pas encore terminé', ar: 'لم يكتمل بعد' },
  finished: { en: 'Everything is finished', fr: 'Tout est terminé', ar: 'كل شيء مكتمل' },
  finishedText: { en: 'No drafts, no missing names, no problems.', fr: 'Aucun brouillon, aucun nom manquant, aucun problème.', ar: 'لا مسودات ولا أسماء ناقصة ولا مشكلات.' },
  voicesText: { en: 'The voice of the device reads them until then.', fr: 'En attendant, la voix de l’appareil les lit.', ar: 'حتى ذلك الحين يقرؤها صوت الجهاز.' },
  voices: { en: 'Own voice: {done} of {all} pictures', fr: 'Voix enregistrée : {done} images sur {all}', ar: 'صور لها تسجيل صوتي: {done} من {all}' },
  since: { en: 'Changed since release {number}', fr: 'Modifié depuis la version {number}', ar: 'ما تغيّر منذ الإصدار {number}' },
  sinceEver: { en: 'Waiting for the first release', fr: 'En attente de la première version', ar: 'بانتظار الإصدار الأول' },
  noChanges: { en: 'Nothing has changed since then.', fr: 'Rien n’a changé depuis.', ar: 'لم يتغير شيء منذ ذلك الحين.' },
  allChanges: { en: 'All changes', fr: 'Toutes les modifications', ar: 'كل التعديلات' },
});

const names = (id: string, en: [string, string], fr: [string, string], ar: string) =>
  definePlural(`admin.overview.${id}`, {
    en: { one: `{count} thing ${en[0]}`, other: `{count} things ${en[1]}` },
    fr: { one: `{count} élément ${fr[0]}`, other: `{count} éléments ${fr[1]}` },
    ar: { one: `عنصر واحد ${ar}`, two: `عنصران ${ar}`, few: `{count} عناصر ${ar}`, many: `{count} عنصرًا ${ar}`, other: `{count} عنصر ${ar}` },
  });

export const OP = {
  blocking: definePlural('admin.overview.blocking', {
    en: { one: '{count} problem stops the next release', other: '{count} problems stop the next release' },
    fr: { one: '{count} problème bloque la prochaine version', other: '{count} problèmes bloquent la prochaine version' },
    ar: { one: 'مشكلة واحدة تمنع الإصدار القادم', two: 'مشكلتان تمنعان الإصدار القادم', few: '{count} مشكلات تمنع الإصدار القادم', many: '{count} مشكلة تمنع الإصدار القادم', other: '{count} مشكلة تمنع الإصدار القادم' },
  }),
  activities: definePlural('admin.overview.activities', {
    en: { one: '{count} activity has a problem', other: '{count} activities have a problem' },
    fr: { one: '{count} activité a un problème', other: '{count} activités ont un problème' },
    ar: { one: 'في نشاط واحد مشكلة', two: 'في نشاطين مشكلة', few: 'في {count} أنشطة مشكلة', many: 'في {count} نشاطًا مشكلة', other: 'في {count} نشاط مشكلة' },
  }),
  rewards: definePlural('admin.overview.rewards', {
    en: { one: '{count} reward whose goal is out of reach', other: '{count} rewards whose goal is out of reach' },
    fr: { one: '{count} récompense dont l’objectif est hors de portée', other: '{count} récompenses dont l’objectif est hors de portée' },
    ar: { one: 'مكافأة واحدة لا يمكن بلوغ هدفها', two: 'مكافأتان لا يمكن بلوغ هدفيهما', few: '{count} مكافآت لا يمكن بلوغ أهدافها', many: '{count} مكافأة لا يمكن بلوغ أهدافها', other: '{count} مكافأة لا يمكن بلوغ أهدافها' },
  }),
  drafts: definePlural('admin.overview.drafts', {
    en: { one: '{count} draft', other: '{count} drafts' },
    fr: { one: '{count} brouillon', other: '{count} brouillons' },
    ar: { one: 'مسودة واحدة', two: 'مسودتان', few: '{count} مسودات', many: '{count} مسودة', other: '{count} مسودة' },
  }),
  'name-en': names('name-en', ['without an English name', 'without an English name'], ['sans nom en anglais', 'sans nom en anglais'], 'بلا اسم بالإنكليزية'),
  'name-fr': names('name-fr', ['without a French name', 'without a French name'], ['sans nom en français', 'sans nom en français'], 'بلا اسم بالفرنسية'),
  'name-ar': names('name-ar', ['without an Arabic name', 'without an Arabic name'], ['sans nom en arabe', 'sans nom en arabe'], 'بلا اسم بالعربية'),
  waiting: definePlural('admin.overview.waiting', {
    en: { one: '{count} change is waiting for release {number}.', other: '{count} changes are waiting for release {number}.' },
    fr: { one: '{count} modification attend la version {number}.', other: '{count} modifications attendent la version {number}.' },
    ar: { one: 'تعديل واحد ينتظر الإصدار {number}.', two: 'تعديلان ينتظران الإصدار {number}.', few: '{count} تعديلات تنتظر الإصدار {number}.', many: '{count} تعديلًا ينتظر الإصدار {number}.', other: '{count} تعديل ينتظر الإصدار {number}.' },
  }),
  lessons: definePlural('admin.overview.lessons', {
    en: { one: '{count} lesson or story', other: '{count} lessons and stories' },
    fr: { one: '{count} leçon ou histoire', other: '{count} leçons et histoires' },
    ar: { zero: 'لا دروس ولا قصص', one: 'درس أو قصة واحدة', two: 'درسان أو قصتان', few: '{count} دروس وقصص', many: '{count} درسًا وقصة', other: '{count} درس وقصة' },
  }),
};
