import { definePlural, defineStrings, type Phrase } from '@zero1/i18n';
import type { AuditAction } from './events.ts';

export const L = defineStrings('admin.log', {
  about: { en: 'Who did what, and the way back when something was deleted.', fr: 'Qui a fait quoi, et comment récupérer ce qui a été supprimé.', ar: 'من فعل ماذا، وكيف تستعيد ما حُذف.' },
  parts: { en: 'Parts of this page', fr: 'Parties de cette page', ar: 'أقسام هذه الصفحة' },
  events: { en: 'What happened', fr: 'Ce qui s’est passé', ar: 'العمليات' },
  deleted: { en: 'Deleted things', fr: 'Éléments supprimés', ar: 'العناصر المحذوفة' },
  storage: { en: 'Storage', fr: 'Stockage', ar: 'التخزين' },

  // Filters
  person: { en: 'Person', fr: 'Personne', ar: 'الشخص' },
  everybody: { en: 'Everybody', fr: 'Tout le monde', ar: 'الجميع' },
  kind: { en: 'What', fr: 'Type d’élément', ar: 'النوع' },
  everyKind: { en: 'Everything', fr: 'Tout', ar: 'كل شيء' },
  action: { en: 'What was done', fr: 'Action', ar: 'الإجراء' },
  everyAction: { en: 'All actions', fr: 'Toutes les actions', ar: 'كل الإجراءات' },
  clear: { en: 'Clear filters', fr: 'Effacer les filtres', ar: 'إلغاء التصفية' },
  nothing: { en: 'Nothing of this kind', fr: 'Rien de ce genre', ar: 'لا شيء من هذا النوع' },
  nothingText: { en: 'Choose another person or another action.', fr: 'Choisissez une autre personne ou une autre action.', ar: 'اختر شخصًا آخر أو إجراءً آخر.' },
  empty: { en: 'Nothing has happened yet', fr: 'Rien ne s’est encore passé', ar: 'لم يحدث شيء بعد' },
  emptyText: { en: 'Everything you save, delete and publish will be written down here.', fr: 'Tout ce que vous enregistrez, supprimez et publiez sera noté ici.', ar: 'يُسجَّل هنا كل ما تحفظه وتحذفه وتنشره.' },
  older: { en: 'Show older entries', fr: 'Afficher les entrées plus anciennes', ar: 'عرض الأقدم' },
  end: { en: 'This is where the log begins.', fr: 'Le journal commence ici.', ar: 'هنا يبدأ السجل.' },
  limit: { en: 'These are the newest {count} entries. Older ones are kept in the database.', fr: 'Voici les {count} entrées les plus récentes. Les plus anciennes restent dans la base de données.', ar: 'هذه أحدث العمليات، وعددها {count}. أما الأقدم فمحفوظ في قاعدة البيانات.' },
  showItems: { en: 'Show them', fr: 'Afficher', ar: 'عرضها' },
  hideItems: { en: 'Hide them', fr: 'Masquer', ar: 'إخفاؤها' },
  gone: { en: 'deleted', fr: 'supprimé', ar: 'محذوف' },
  levels: { en: 'the settings of the levels', fr: 'les réglages des niveaux', ar: 'إعدادات المستويات' },

  // Sentences
  signIn: { en: '{who} signed in', fr: '{who} : connexion', ar: '{who} – تسجيل الدخول' },
  signOut: { en: '{who} signed out', fr: '{who} : déconnexion', ar: '{who} – تسجيل الخروج' },
  create: { en: '{who} added {what}', fr: '{who} a ajouté {what}', ar: '{who} – إضافة ({what})' },
  update: { en: '{who} changed {what}', fr: '{who} a modifié {what}', ar: '{who} – تعديل ({what})' },
  remove: { en: '{who} deleted {what}', fr: '{who} a supprimé {what}', ar: '{who} – حذف ({what})' },
  restore: { en: '{who} brought back {what}', fr: '{who} a restauré {what}', ar: '{who} – استعادة ({what})' },
  upload: { en: '{who} uploaded {what}', fr: '{who} a importé {what}', ar: '{who} – رفع ملفات ({what})' },
  publish: { en: '{who} published release {number}', fr: '{who} a publié la version {number}', ar: '{who} – نشر الإصدار {number}' },
  restoreRelease: { en: '{who} went back to an earlier release: it is now release {number}', fr: '{who} a remis en ligne une version précédente, devenue la version {number}', ar: '{who} – العودة إلى إصدار سابق، وهو الآن الإصدار {number}' },
  restoreReleaseFrom: { en: '{who} went back to release {from}: it is now release {number}', fr: '{who} a remis en ligne la version {from}, devenue la version {number}', ar: '{who} – العودة إلى الإصدار {from}، وهو الآن الإصدار {number}' },
  preview: { en: '{who} tried out the next release', fr: '{who} a essayé la prochaine version', ar: '{who} – تجربة الإصدار القادم' },

  // Deleted things
  deletedText: { en: 'Nothing is gone for good. What you bring back is saved as it was, and goes out with the next release.', fr: 'Rien n’est perdu. Ce que vous restaurez est enregistré tel quel et part avec la prochaine version.', ar: 'لا شيء يضيع نهائيًا. ما تستعيده يُحفظ كما كان ويصدر مع الإصدار القادم.' },
  noneDeleted: { en: 'Nothing is deleted', fr: 'Rien n’est supprimé', ar: 'لا شيء محذوف' },
  noneDeletedText: { en: 'When you delete something, it waits here for the day you need it again.', fr: 'Ce que vous supprimez attend ici le jour où vous en aurez de nouveau besoin.', ar: 'ما تحذفه ينتظر هنا إلى أن تحتاج إليه من جديد.' },

  // Storage
  storageText: { en: 'Pictures and sounds, each stored once, however often it is used.', fr: 'Images et sons, chacun stocké une seule fois, quel que soit le nombre d’utilisations.', ar: 'الصور والأصوات، كل منها مخزّن مرة واحدة مهما كثر استخدامه.' },
  storageKept: {
    en: 'Files stay even when nothing uses them any more. Earlier releases and deleted things need them on the way back.',
    fr: 'Les fichiers restent même si plus rien ne les utilise. Les versions précédentes et les éléments supprimés en ont besoin pour revenir.',
    ar: 'تبقى الملفات حتى لو لم يعد أي شيء يستخدمها، لأن الإصدارات السابقة والعناصر المحذوفة تحتاج إليها عند استعادتها.',
  },
  storageDemo: { en: 'They are on this computer, in the folder of the demo server.', fr: 'Ils se trouvent sur cet ordinateur, dans le dossier du serveur de démonstration.', ar: 'هي على هذا الحاسوب، في مجلد الخادم التجريبي.' },
  storageCloud: { en: 'They are in the storage of your Supabase project.', fr: 'Ils se trouvent dans le stockage de votre projet Supabase.', ar: 'هي في مساحة التخزين لمشروعك على Supabase.' },
  drawings: { en: 'Drawings', fr: 'Dessins', ar: 'رسوم' },
  photos: { en: 'Photos and painted pictures', fr: 'Photos et images peintes', ar: 'صور فوتوغرافية ولوحات' },
  animations: { en: 'Animations', fr: 'Animations', ar: 'رسوم متحركة' },
  sounds: { en: 'Sounds and voices', fr: 'Sons et voix', ar: 'أصوات وتسجيلات' },
  films: { en: 'Films', fr: 'Vidéos', ar: 'مقاطع فيديو' },
});

/** Actions as the filter names them. */
export const ACTIONS: Record<AuditAction, Phrase> = defineStrings('admin.log.actions', {
  create: { en: 'Added', fr: 'Ajouts', ar: 'إضافة' },
  update: { en: 'Changed', fr: 'Modifications', ar: 'تعديل' },
  remove: { en: 'Deleted', fr: 'Suppressions', ar: 'حذف' },
  restore: { en: 'Brought back', fr: 'Restaurations', ar: 'استعادة' },
  upload: { en: 'Uploaded', fr: 'Importations', ar: 'رفع ملفات' },
  publish: { en: 'Published', fr: 'Publications', ar: 'نشر' },
  'restore-release': { en: 'Went back to a release', fr: 'Retours à une version', ar: 'عودة إلى إصدار' },
  preview: { en: 'Tried out', fr: 'Essais', ar: 'تجربة' },
  'sign-in': { en: 'Signed in', fr: 'Connexions', ar: 'تسجيل الدخول' },
  'sign-out': { en: 'Signed out', fr: 'Déconnexions', ar: 'تسجيل الخروج' },
});

export const LP = {
  files: definePlural('admin.log.files', {
    en: { one: '{count} file', other: '{count} files' },
    fr: { one: '{count} fichier', other: '{count} fichiers' },
    ar: { zero: 'لا ملفات', one: 'ملف واحد', two: 'ملفان', few: '{count} ملفات', many: '{count} ملفًا', other: '{count} ملف' },
  }),
  things: definePlural('admin.log.things', {
    en: { one: '{count} thing', other: '{count} things' },
    fr: { one: '{count} élément', other: '{count} éléments' },
    ar: { zero: 'لا شيء', one: 'عنصر واحد', two: 'عنصران', few: '{count} عناصر', many: '{count} عنصرًا', other: '{count} عنصر' },
  }),
};
