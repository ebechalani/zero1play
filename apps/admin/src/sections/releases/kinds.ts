import type { ItemKind } from '@zero1/core';
import { definePlural, type PluralPhrase } from '@zero1/i18n';

/** Items of a kind, counted: "3 pictures". */
export const COUNTED: Record<ItemKind, PluralPhrase> = {
  resource: definePlural('admin.counted.resource', {
    en: { one: '{count} picture', other: '{count} pictures' },
    fr: { one: '{count} image', other: '{count} images' },
    ar: { zero: 'لا صور', one: 'صورة واحدة', two: 'صورتان', few: '{count} صور', many: '{count} صورة', other: '{count} صورة' },
  }),
  activity: definePlural('admin.counted.activity', {
    en: { one: '{count} activity', other: '{count} activities' },
    fr: { one: '{count} activité', other: '{count} activités' },
    ar: { zero: 'لا أنشطة', one: 'نشاط واحد', two: 'نشاطان', few: '{count} أنشطة', many: '{count} نشاطًا', other: '{count} نشاط' },
  }),
  sequence: definePlural('admin.counted.sequence', {
    en: { one: '{count} lesson', other: '{count} lessons' },
    fr: { one: '{count} leçon', other: '{count} leçons' },
    ar: { zero: 'لا دروس', one: 'درس واحد', two: 'درسان', few: '{count} دروس', many: '{count} درسًا', other: '{count} درس' },
  }),
  mission: definePlural('admin.counted.mission', {
    en: { one: '{count} story', other: '{count} stories' },
    fr: { one: '{count} histoire', other: '{count} histoires' },
    ar: { zero: 'لا قصص', one: 'قصة واحدة', two: 'قصتان', few: '{count} قصص', many: '{count} قصة', other: '{count} قصة' },
  }),
  pack: definePlural('admin.counted.pack', {
    en: { one: '{count} pack', other: '{count} packs' },
    fr: { one: '{count} pack', other: '{count} packs' },
    ar: { zero: 'لا حزم', one: 'حزمة واحدة', two: 'حزمتان', few: '{count} حزم', many: '{count} حزمة', other: '{count} حزمة' },
  }),
  collection: definePlural('admin.counted.collection', {
    en: { one: '{count} collection', other: '{count} collections' },
    fr: { one: '{count} collection', other: '{count} collections' },
    ar: { zero: 'لا مجموعات', one: 'مجموعة واحدة', two: 'مجموعتان', few: '{count} مجموعات', many: '{count} مجموعة', other: '{count} مجموعة' },
  }),
  world: definePlural('admin.counted.world', {
    en: { one: '{count} world', other: '{count} worlds' },
    fr: { one: '{count} monde', other: '{count} mondes' },
    ar: { zero: 'لا عوالم', one: 'عالم واحد', two: 'عالمان', few: '{count} عوالم', many: '{count} عالمًا', other: '{count} عالم' },
  }),
  category: definePlural('admin.counted.category', {
    en: { one: '{count} category', other: '{count} categories' },
    fr: { one: '{count} catégorie', other: '{count} catégories' },
    ar: { zero: 'لا فئات', one: 'فئة واحدة', two: 'فئتان', few: '{count} فئات', many: '{count} فئة', other: '{count} فئة' },
  }),
  attribute: definePlural('admin.counted.attribute', {
    en: { one: '{count} fact', other: '{count} facts' },
    fr: { one: '{count} caractéristique', other: '{count} caractéristiques' },
    ar: { zero: 'لا صفات', one: 'صفة واحدة', two: 'صفتان', few: '{count} صفات', many: '{count} صفة', other: '{count} صفة' },
  }),
  tag: definePlural('admin.counted.tag', {
    en: { one: '{count} tag', other: '{count} tags' },
    fr: { one: '{count} mot-clé', other: '{count} mots-clés' },
    ar: { zero: 'لا وسوم', one: 'وسم واحد', two: 'وسمان', few: '{count} وسوم', many: '{count} وسمًا', other: '{count} وسم' },
  }),
  skill: definePlural('admin.counted.skill', {
    en: { one: '{count} skill', other: '{count} skills' },
    fr: { one: '{count} compétence', other: '{count} compétences' },
    ar: { zero: 'لا مهارات', one: 'مهارة واحدة', two: 'مهارتان', few: '{count} مهارات', many: '{count} مهارة', other: '{count} مهارة' },
  }),
  theme: definePlural('admin.counted.theme', {
    en: { one: '{count} theme', other: '{count} themes' },
    fr: { one: '{count} thème', other: '{count} thèmes' },
    ar: { zero: 'لا سمات', one: 'سمة واحدة', two: 'سمتان', few: '{count} سمات', many: '{count} سمة', other: '{count} سمة' },
  }),
  template: definePlural('admin.counted.template', {
    en: { one: '{count} template', other: '{count} templates' },
    fr: { one: '{count} modèle', other: '{count} modèles' },
    ar: { zero: 'لا قوالب', one: 'قالب واحد', two: 'قالبان', few: '{count} قوالب', many: '{count} قالبًا', other: '{count} قالب' },
  }),
  curriculum: definePlural('admin.counted.curriculum', {
    en: { one: '{count} curriculum entry', other: '{count} curriculum entries' },
    fr: { one: '{count} élément du programme', other: '{count} éléments du programme' },
    ar: { zero: 'لا عناصر من المنهاج', one: 'عنصر واحد من المنهاج', two: 'عنصران من المنهاج', few: '{count} عناصر من المنهاج', many: '{count} عنصرًا من المنهاج', other: '{count} عنصر من المنهاج' },
  }),
  reward: definePlural('admin.counted.reward', {
    en: { one: '{count} reward', other: '{count} rewards' },
    fr: { one: '{count} récompense', other: '{count} récompenses' },
    ar: { zero: 'لا مكافآت', one: 'مكافأة واحدة', two: 'مكافأتان', few: '{count} مكافآت', many: '{count} مكافأة', other: '{count} مكافأة' },
  }),
  translation: definePlural('admin.counted.translation', {
    en: { one: '{count} translation', other: '{count} translations' },
    fr: { one: '{count} traduction', other: '{count} traductions' },
    ar: { zero: 'لا ترجمات', one: 'ترجمة واحدة', two: 'ترجمتان', few: '{count} ترجمات', many: '{count} ترجمة', other: '{count} ترجمة' },
  }),
  difficulty: definePlural('admin.counted.difficulty', {
    en: { one: 'Settings of the levels', other: 'Settings of the levels' },
    fr: { one: 'Réglages des niveaux', other: 'Réglages des niveaux' },
    ar: { one: 'إعدادات المستويات', other: 'إعدادات المستويات' },
  }),
};
