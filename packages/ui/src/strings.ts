import { definePlural, defineStrings } from '@zero1/i18n';

/** Texts of the controls for children. Arabic is fully vowelled. */
export const K = defineStrings('ui.kids', {
  close: { en: 'Close', fr: 'Fermer', ar: 'إِغْلَاق' },
  listen: { en: 'Listen', fr: 'Écouter', ar: 'اِسْتَمِعْ' },
  round: { en: 'Round {n} of {count}', fr: 'Manche {n} sur {count}', ar: 'اَلْجَوْلَةُ {n} مِنْ {count}' },
  roundsDone: { en: 'All rounds done', fr: 'Toutes les manches sont terminées', ar: 'اِنْتَهَتْ كُلُّ الْجَوْلَات' },
  page: { en: 'Page {n} of {count}', fr: 'Page {n} sur {count}', ar: 'اَلصَّفْحَةُ {n} مِنْ {count}' },
  pages: { en: 'Pages', fr: 'Pages', ar: 'اَلصَّفَحَات' },
});

export const STARS = definePlural('ui.kids.stars', {
  en: { one: '{count} star out of {max}', other: '{count} stars out of {max}' },
  fr: { one: '{count} étoile sur {max}', other: '{count} étoiles sur {max}' },
  ar: {
    zero: 'لَا نُجُومَ مِنْ {max}',
    one: 'نَجْمَةٌ وَاحِدَةٌ مِنْ {max}',
    two: 'نَجْمَتَانِ مِنْ {max}',
    few: '{count} نُجُومٍ مِنْ {max}',
    other: '{count} نَجْمَةً مِنْ {max}',
  },
});

/** Texts of the controls for teachers and administrators. */
export const S = defineStrings('ui', {
  close: { en: 'Close', fr: 'Fermer', ar: 'إغلاق' },
  cancel: { en: 'Cancel', fr: 'Annuler', ar: 'إلغاء' },
  confirm: { en: 'Continue', fr: 'Continuer', ar: 'متابعة' },
  loading: { en: 'Loading', fr: 'Chargement', ar: 'جارٍ التحميل' },
  optional: { en: 'optional', fr: 'facultatif', ar: 'اختياري' },
  search: { en: 'Search', fr: 'Rechercher', ar: 'بحث' },
  clear: { en: 'Clear', fr: 'Effacer', ar: 'مسح' },
  showPassword: { en: 'Show password', fr: 'Afficher le mot de passe', ar: 'إظهار كلمة المرور' },
  hidePassword: { en: 'Hide password', fr: 'Masquer le mot de passe', ar: 'إخفاء كلمة المرور' },
  increase: { en: 'Increase', fr: 'Augmenter', ar: 'زيادة' },
  decrease: { en: 'Decrease', fr: 'Diminuer', ar: 'تقليل' },
  remove: { en: 'Remove {name}', fr: 'Retirer {name}', ar: 'إزالة {name}' },
  notifications: { en: 'Notifications', fr: 'Notifications', ar: 'الإشعارات' },
  languageFilled: { en: '{language}, filled in', fr: '{language}, rempli', ar: '{language}، مكتمل' },
  languageMissing: { en: '{language}, missing', fr: '{language}, manquant', ar: '{language}، ناقص' },

  selectAll: { en: 'Select all', fr: 'Tout choisir', ar: 'تحديد الكل' },
  selectRow: { en: 'Select {name}', fr: 'Choisir {name}', ar: 'تحديد {name}' },
  clearSelection: { en: 'Clear selection', fr: 'Ne rien choisir', ar: 'إلغاء التحديد' },
  actions: { en: 'Actions', fr: 'Actions', ar: 'إجراءات' },
  nothingYet: { en: 'Nothing here yet', fr: 'Rien ici pour l’instant', ar: 'لا يوجد شيء هنا بعد' },

  chooseFile: { en: 'Choose a file', fr: 'Choisir un fichier', ar: 'اختيار ملف' },
  chooseFiles: { en: 'Choose files', fr: 'Choisir des fichiers', ar: 'اختيار ملفات' },
  orDrop: { en: 'or drag it here', fr: 'ou glissez-le ici', ar: 'أو اسحبه إلى هنا' },
  orDropMany: { en: 'or drag them here', fr: 'ou glissez-les ici', ar: 'أو اسحبها إلى هنا' },
  comma: { en: ', ', fr: ', ', ar: '، ' },
  letGo: { en: 'Let go to add', fr: 'Relâchez pour ajouter', ar: 'أفلت للإضافة' },
  upTo: { en: 'up to {size}', fr: '{size} maximum', ar: 'بحد أقصى {size}' },
  wrongType: {
    en: '{name}: this type of file is not supported.',
    fr: '{name} : ce type de fichier n’est pas accepté.',
    ar: '{name}: هذا النوع من الملفات غير مدعوم.',
  },
  tooBig: {
    en: '{name} is too big. The limit is {size}.',
    fr: '{name} est trop volumineux. La limite est de {size}.',
    ar: 'الملف {name} كبير جدًا. الحد الأقصى {size}.',
  },
  emptyFile: { en: '{name} is empty.', fr: '{name} est vide.', ar: 'الملف {name} فارغ.' },
  oneFile: { en: 'Please add one file only.', fr: 'Ajoutez un seul fichier.', ar: 'أضف ملفًا واحدًا فقط.' },

  blue: { en: 'Blue', fr: 'Bleu', ar: 'أزرق' },
  turquoise: { en: 'Turquoise', fr: 'Turquoise', ar: 'فيروزي' },
  leaf: { en: 'Green', fr: 'Vert', ar: 'أخضر' },
  yellow: { en: 'Yellow', fr: 'Jaune', ar: 'أصفر' },
  orange: { en: 'Orange', fr: 'Orange', ar: 'برتقالي' },
  coral: { en: 'Coral', fr: 'Corail', ar: 'مرجاني' },
  pink: { en: 'Pink', fr: 'Rose', ar: 'وردي' },
  purple: { en: 'Purple', fr: 'Violet', ar: 'بنفسجي' },
  wood: { en: 'Sand', fr: 'Sable', ar: 'رملي' },
  slate: { en: 'Slate', fr: 'Ardoise', ar: 'أردوازي' },
  customColor: { en: 'Another colour', fr: 'Une autre couleur', ar: 'لون آخر' },
});

export const SELECTED = definePlural('ui.selected', {
  en: { other: '{count} selected' },
  fr: { one: 'Sélection : {count}', other: 'Sélection : {count}' },
  ar: {
    zero: 'لا شيء محدد',
    one: 'عنصر واحد محدد',
    two: 'عنصران محددان',
    few: '{count} عناصر محددة',
    many: '{count} عنصرًا محددًا',
    other: '{count} عنصر محدد',
  },
});

export const CHARACTERS_LEFT = definePlural('ui.charactersLeft', {
  en: { one: '{count} character left', other: '{count} characters left' },
  fr: { one: '{count} caractère restant', other: '{count} caractères restants' },
  ar: {
    zero: 'لا أحرف متبقية',
    one: 'حرف واحد متبقٍ',
    two: 'حرفان متبقيان',
    few: '{count} أحرف متبقية',
    many: '{count} حرفًا متبقيًا',
    other: '{count} حرف متبقٍ',
  },
});
