import { definePlural, defineStrings } from '@zero1/i18n';

export const S = defineStrings('admin.app', {
  portal: { en: 'Administration', fr: 'Administration', ar: 'الإدارة' },
  demo: { en: 'Demo mode', fr: 'Mode démo', ar: 'وضع تجريبي' },
  demoShort: { en: 'Demo', fr: 'Démo', ar: 'تجريبي' },
  demoText: {
    en: 'Everything is saved on this computer only. Connect Supabase to publish for everybody.',
    fr: 'Tout est enregistré sur cet ordinateur seulement. Connectez Supabase afin de publier pour tout le monde.',
    ar: 'يُحفظ كل شيء على هذا الحاسوب فقط. اربط البوابة بخدمة Supabase لتنشر للجميع.',
  },

  // Sign in
  signIn: { en: 'Sign in', fr: 'Se connecter', ar: 'تسجيل الدخول' },
  /** Names are not cut in two at the end of a line. */
  createdBy: {
    en: 'Created by Eddy Bachaalany for Zero1 Education',
    fr: 'Créé par Eddy Bachaalany pour Zero1 Education',
    ar: 'من ابتكار Eddy Bachaalany لمؤسسة Zero1 Education',
  },
  signInText: { en: 'For the owners of Zero1 Education.', fr: 'Réservé aux propriétaires de Zero1 Education.', ar: 'لأصحاب Zero1 Education.' },
  email: { en: 'Email', fr: 'E-mail', ar: 'البريد الإلكتروني' },
  password: { en: 'Password', fr: 'Mot de passe', ar: 'كلمة المرور' },
  code: { en: 'Code from your authenticator app', fr: 'Code de votre application d’authentification', ar: 'الرمز من تطبيق المصادقة' },
  codeText: { en: 'Six digits that change every 30 seconds.', fr: 'Six chiffres qui changent toutes les 30 secondes.', ar: 'ستة أرقام تتغير كل 30 ثانية.' },
  demoAccounts: {
    en: 'Demo accounts are in the file services/content-server/demo-admins.json.',
    fr: 'Les comptes de démonstration se trouvent dans le fichier services/content-server/demo-admins.json.',
    ar: 'الحسابات التجريبية موجودة في الملف services/content-server/demo-admins.json.',
  },
  security: { en: 'Password and security', fr: 'Mot de passe et sécurité', ar: 'كلمة المرور والأمان' },
  licences: { en: 'Third-party licences', fr: 'Licences tierces', ar: 'تراخيص الخطوط والبرامج' },
  signOut: { en: 'Sign out', fr: 'Se déconnecter', ar: 'تسجيل الخروج' },
  loading: { en: 'Loading the library…', fr: 'Chargement de la bibliothèque…', ar: 'جارٍ تحميل المكتبة…' },
  loadFailed: { en: 'The content could not be loaded', fr: 'Le contenu n’a pas pu être chargé', ar: 'تعذّر تحميل المحتوى' },
  tryAgain: { en: 'Try again', fr: 'Réessayer', ar: 'إعادة المحاولة' },

  // Navigation
  menu: { en: 'Menu', fr: 'Menu', ar: 'القائمة' },
  language: { en: 'Language', fr: 'Langue', ar: 'اللغة' },
  overview: { en: 'Overview', fr: 'Vue d’ensemble', ar: 'نظرة عامة' },
  content: { en: 'Content', fr: 'Contenu', ar: 'المحتوى' },
  library: { en: 'Library', fr: 'Bibliothèque', ar: 'المكتبة' },
  activities: { en: 'Activities', fr: 'Activités', ar: 'الأنشطة' },
  lessons: { en: 'Lessons and stories', fr: 'Leçons et histoires', ar: 'الدروس والقصص' },
  packs: { en: 'Packs', fr: 'Packs', ar: 'الحزم' },
  collections: { en: 'Collections', fr: 'Collections', ar: 'المجموعات' },
  structure: { en: 'Structure', fr: 'Structure', ar: 'التنظيم' },
  worlds: { en: 'Worlds', fr: 'Mondes', ar: 'العوالم' },
  categories: { en: 'Categories and facts', fr: 'Catégories et caractéristiques', ar: 'الفئات والصفات' },
  themes: { en: 'Themes', fr: 'Thèmes', ar: 'السمات' },
  templates: { en: 'Templates and levels', fr: 'Modèles et niveaux', ar: 'القوالب والمستويات' },
  curriculum: { en: 'Curriculum', fr: 'Programme', ar: 'المنهاج' },
  rewards: { en: 'Rewards', fr: 'Récompenses', ar: 'المكافآت' },
  translations: { en: 'Translations', fr: 'Traductions', ar: 'الترجمات' },
  publishing: { en: 'Publishing', fr: 'Publication', ar: 'النشر' },
  releases: { en: 'Releases', fr: 'Versions publiées', ar: 'الإصدارات' },
  log: { en: 'Activity log', fr: 'Journal', ar: 'سجل العمليات' },
  allPublished: { en: 'Everything is published', fr: 'Tout est publié', ar: 'كل شيء منشور' },
  publish: { en: 'Publish', fr: 'Publier', ar: 'نشر' },

  // Failures
  oops: { en: 'This page has a problem', fr: 'Cette page rencontre un problème', ar: 'حدثت مشكلة في هذه الصفحة' },
  oopsText: { en: 'Your saved work is safe. Loading the portal again usually helps.', fr: 'Ce que vous avez enregistré est intact. Il suffit souvent de recharger le portail.', ar: 'كل ما حفظته في أمان. تكفي عادةً إعادة تحميل البوابة.' },
  notLoaded: { en: 'This page could not be loaded', fr: 'Cette page n’a pas pu être chargée', ar: 'تعذّر تحميل هذه الصفحة' },
  notLoadedText: {
    en: 'Check the connection and try again. Everything you saved is safe.',
    fr: 'Vérifiez la connexion, puis réessayez. Ce que vous avez enregistré est intact.',
    ar: 'تحقق من الاتصال ثم حاول من جديد. كل ما حفظته في أمان.',
  },
  reload: { en: 'Load again', fr: 'Recharger', ar: 'إعادة التحميل' },
  notFound: { en: 'This does not exist any more', fr: 'Cet élément n’existe plus', ar: 'هذا العنصر لم يعد موجودًا' },
  notFoundText: { en: 'It may have been deleted. Deleted things can be brought back in the activity log.', fr: 'Il a peut-être été supprimé. Vous pouvez restaurer les éléments supprimés depuis le journal.', ar: 'ربما حُذف. يمكن استعادة العناصر المحذوفة من سجل العمليات.' },
  back: { en: 'Back', fr: 'Retour', ar: 'رجوع' },
});

/** The dialog in which administrators protect their own account. */
export const SECURITY = defineStrings('admin.security', {
  app: { en: 'Authenticator app', fr: 'Application d’authentification', ar: 'تطبيق المصادقة' },
  appText: {
    en: 'With an app on your phone, a stolen password alone opens nothing. Any app for six-digit codes works.',
    fr: 'Avec une application sur votre téléphone, un mot de passe volé ne suffit pas pour entrer. Toute application de codes à six chiffres convient.',
    ar: 'مع تطبيق على هاتفك لا تكفي كلمة مرور مسروقة للدخول. يصلح لذلك أي تطبيق يولّد رموزًا من ستة أرقام.',
  },
  isOn: { en: 'On', fr: 'Activée', ar: 'مفعّل' },
  isOff: { en: 'Off', fr: 'Désactivée', ar: 'غير مفعّل' },
  connect: { en: 'Connect an app', fr: 'Associer une application', ar: 'ربط تطبيق' },
  disconnect: { en: 'Remove the app', fr: 'Retirer l’application', ar: 'إزالة التطبيق' },
  disconnectTitle: { en: 'Sign in without a code from now on?', fr: 'Se connecter sans code à l’avenir ?', ar: 'تسجيل الدخول من دون رمز من الآن فصاعدًا؟' },
  disconnectText: {
    en: 'Then the password alone is enough to change and publish content.',
    fr: 'Le mot de passe suffira alors pour modifier et publier du contenu.',
    ar: 'عندها تكفي كلمة المرور وحدها لتعديل المحتوى ونشره.',
  },
  scan: { en: 'Scan this picture with the app, then type the code it shows.', fr: 'Scannez cette image avec l’application, puis saisissez le code affiché.', ar: 'امسح هذه الصورة ضوئيًا بالتطبيق، ثم اكتب الرمز الذي يظهر.' },
  picture: { en: 'QR code to scan', fr: 'QR code à scanner', ar: 'رمز QR للمسح الضوئي' },
  secret: { en: 'Or type this key into the app', fr: 'Ou saisissez cette clé dans l’application', ar: 'أو اكتب هذا المفتاح في التطبيق' },
  code: { en: 'Six-digit code', fr: 'Code à six chiffres', ar: 'الرمز المكوّن من ستة أرقام' },
  confirm: { en: 'Turn on', fr: 'Activer', ar: 'تفعيل' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  done: { en: 'From now on, signing in needs a code', fr: 'La connexion demande désormais un code', ar: 'أصبح تسجيل الدخول يحتاج إلى رمز' },
  removed: { en: 'Signing in no longer needs a code', fr: 'La connexion ne demande plus de code', ar: 'لم يعد تسجيل الدخول يحتاج إلى رمز' },
  wrongCode: { en: 'This code is not right. Take the newest one from the app.', fr: 'Ce code est incorrect. Prenez le plus récent dans l’application.', ar: 'هذا الرمز غير صحيح. اكتب أحدث رمز يظهر في التطبيق.' },
  password: { en: 'New password', fr: 'Nouveau mot de passe', ar: 'كلمة مرور جديدة' },
  passwordText: { en: 'At least 12 characters with capital letters, small letters and digits.', fr: 'Au moins 12 caractères avec des majuscules, des minuscules et des chiffres.', ar: '12 حرفًا على الأقل، فيها أحرف كبيرة وصغيرة وأرقام.' },
  tooWeak: { en: 'Please choose a longer password with capital letters, small letters and digits.', fr: 'Choisissez un mot de passe plus long avec des majuscules, des minuscules et des chiffres.', ar: 'اختر كلمة مرور أطول فيها أحرف كبيرة وصغيرة وأرقام.' },
  change: { en: 'Change password', fr: 'Changer le mot de passe', ar: 'تغيير كلمة المرور' },
  changed: { en: 'The password was changed', fr: 'Le mot de passe a été changé', ar: 'تغيّرت كلمة المرور' },
});

export const P = {
  waiting: definePlural('admin.app.waiting', {
    en: { one: '{count} change waiting', other: '{count} changes waiting' },
    fr: { one: '{count} modification en attente', other: '{count} modifications en attente' },
    ar: { zero: 'لا تعديلات في الانتظار', one: 'تعديل واحد في الانتظار', two: 'تعديلان في الانتظار', few: '{count} تعديلات في الانتظار', many: '{count} تعديلًا في الانتظار', other: '{count} تعديل في الانتظار' },
  }),
};

/** What went wrong, for people. */
export const ERRORS = defineStrings('admin.errors', {
  'signed-out': { en: 'You were signed out. Sign in again to go on.', fr: 'Votre session est terminée. Reconnectez-vous pour continuer.', ar: 'انتهت الجلسة. سجّل الدخول من جديد للمتابعة.' },
  'wrong-credentials': { en: 'The email or the password is not right.', fr: 'L’e-mail ou le mot de passe est incorrect.', ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' },
  'too-many-attempts': { en: 'Too many attempts. Please wait a few minutes.', fr: 'Trop de tentatives. Patientez quelques minutes.', ar: 'محاولات كثيرة. انتظر بضع دقائق.' },
  conflict: { en: 'Somebody else has saved a newer version in the meantime.', fr: 'Quelqu’un d’autre a enregistré une version plus récente entre-temps.', ar: 'حفظ شخص آخر نسخة أحدث في هذه الأثناء.' },
  invalid: { en: 'Something is not complete or not valid yet.', fr: 'Il manque quelque chose, ou une valeur n’est pas valide.', ar: 'هناك شيء غير مكتمل أو غير صالح.' },
  'not-found': { en: 'This does not exist any more.', fr: 'Cet élément n’existe plus.', ar: 'هذا العنصر لم يعد موجودًا.' },
  'too-large': { en: 'This file is too large.', fr: 'Ce fichier est trop volumineux.', ar: 'هذا الملف كبير جدًا.' },
  busy: { en: 'Something is being published right now. Try again in a moment.', fr: 'Une publication est en cours. Réessayez dans un instant.', ar: 'تجري الآن عملية نشر. حاول بعد لحظات.' },
  offline: { en: 'The content server cannot be reached.', fr: 'Le serveur de contenu est injoignable.', ar: 'تعذّر الوصول إلى خادم المحتوى.' },
  server: { en: 'The server has a problem. Nothing was changed.', fr: 'Le serveur a rencontré un problème. Rien n’a été modifié.', ar: 'واجه الخادم مشكلة. لم يتغير شيء.' },
});
