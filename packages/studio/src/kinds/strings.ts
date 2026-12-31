import type { Template } from '@zero1/core';
import { defineStrings, type Phrase } from '@zero1/i18n';

export const S = defineStrings('studio.kinds', {
  search: { en: 'Search for a kind of game', fr: 'Chercher un type de jeu', ar: 'ابحث عن نوع من الألعاب' },
  groups: { en: 'Groups of games', fr: 'Familles de jeux', ar: 'مجموعات الألعاب' },
  all: { en: 'All', fr: 'Tous', ar: 'الكل' },
  allOf: { en: 'Show all {count}', fr: 'Afficher les {count}', ar: 'عرض الكل ({count})' },
  nothing: { en: 'No kind of game fits', fr: 'Aucun type de jeu ne correspond', ar: 'لا يوجد نوع مناسب' },
  nothingText: { en: 'Try another word.', fr: 'Essayez un autre mot.', ar: 'جرّب كلمة أخرى.' },
  showAll: { en: 'Show all kinds of games', fr: 'Afficher tous les types de jeux', ar: 'عرض كل أنواع الألعاب' },

  matching: { en: 'Match and remember', fr: 'Associer et mémoriser', ar: 'مطابقة وتذكّر' },
  math: { en: 'Numbers', fr: 'Nombres', ar: 'أعداد' },
  language: { en: 'Words and sounds', fr: 'Mots et sons', ar: 'كلمات وأصوات' },
  logic: { en: 'Sort and think', fr: 'Trier et réfléchir', ar: 'تصنيف وتفكير' },
  coding: { en: 'First steps in coding', fr: 'Premiers pas en programmation', ar: 'خطوات أولى في البرمجة' },
  strategy: { en: 'Board games and skill', fr: 'Jeux de société et d’adresse', ar: 'ألعاب الطاولة والمهارة' },
  science: { en: 'Science and the world', fr: 'Sciences et découverte du monde', ar: 'العلوم واكتشاف العالم' },
  creative: { en: 'Drawing and music', fr: 'Dessin et musique', ar: 'الرسم والموسيقى' },
  digital: { en: 'Computers and safety', fr: 'Numérique et sécurité', ar: 'الحاسوب والأمان' },
});

/** The groups in which teachers and administrators see the kinds of games. */
export const GROUPS: readonly { id: Template['group']; name: Phrase }[] = [
  { id: 'matching', name: S.matching },
  { id: 'math', name: S.math },
  { id: 'language', name: S.language },
  { id: 'logic', name: S.logic },
  { id: 'strategy', name: S.strategy },
  { id: 'science', name: S.science },
  { id: 'creative', name: S.creative },
  { id: 'coding', name: S.coding },
  { id: 'digital', name: S.digital },
];
