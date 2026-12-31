import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'make-the-fraction', engineId: 'fractions', group: 'math', preset: { mode: 'make' },
    name: text('Colour the fraction', 'Colorie la fraction', 'لِنُلَوِّنِ الْكَسْر'),
    description: text(
      'Children colour three quarters of a cake, two thirds of a bar of chocolate, and later five quarters. You choose how many parts there are.',
      'Les enfants colorient trois quarts d’un gâteau, deux tiers d’une tablette de chocolat, puis cinq quarts. Vous choisissez le nombre de parts.',
      'يلوّن الأطفال ثلاثة أرباع كعكة، وثلثي لوح شوكولاتة، ثم خمسة أرباع. أنتم تختارون عدد الأجزاء.',
    ),
  },
  {
    id: 'name-the-fraction', engineId: 'fractions', group: 'math', preset: { mode: 'name' },
    name: text('What is the fraction called?', 'Comment s’appelle cette fraction ?', 'مَا اسْمُ هٰذَا الْكَسْر؟'),
    description: text(
      'Some parts are coloured, and children turn two wheels until the fraction is right. One half counts for two quarters, too.',
      'Des parts sont coloriées et les enfants tournent deux roues jusqu’à la bonne fraction. Un demi est accepté aussi pour deux quarts.',
      'بعض الأجزاء ملوّنة، ويدير الأطفال عجلتين حتى يظهر الكسر الصحيح. النصف مقبول أيضًا بدلًا من الربعين.',
    ),
  },
  {
    id: 'the-same-amount', engineId: 'fractions', group: 'math', preset: { mode: 'same' },
    name: text('The same amount', 'La même quantité', 'كَمِّيَّاتٌ مُتَسَاوِيَة'),
    description: text(
      'Children find two fractions that are the same amount, such as 1/2 and 2/4, and the one that is the most. With pictures or with numbers only.',
      'Les enfants trouvent deux fractions égales, comme 1/2 et 2/4, et la plus grande de toutes. Avec des images ou seulement des nombres.',
      'يجد الأطفال كسرين متساويين مثل النصف والربعين، ويجدون الكسر الأكبر. مع صور أو بالأعداد وحدها.',
    ),
  },
  {
    id: 'ten-slices', engineId: 'fractions', group: 'math', preset: { mode: 'tenths' },
    name: text('Ten slices', 'Dix tranches', 'عَشْرُ شَرَائِح'),
    description: text(
      'Ten slices make one whole bar. Children lay decimal numbers with bars and slices, and read them.',
      'Dix tranches font une barre entière. Les enfants composent des nombres décimaux avec des barres et des tranches, et les lisent.',
      'عشر شرائح تصنع قالبًا كاملًا. يركّب الأطفال أعدادًا عشرية من القوالب والشرائح ويقرؤونها.',
    ),
  },
  {
    id: 'add-and-take-tenths', engineId: 'fractions', group: 'math', preset: { mode: 'tenths-both' },
    name: text('Add and take away slices', 'Ajouter et enlever des tranches', 'نَجْمَعُ الشَّرَائِحَ وَنَطْرَحُهَا'),
    description: text(
      'Children add and subtract decimal numbers with real slices: ten of them jump together to a whole bar, and a bar is cut again when slices are missing.',
      'Les enfants additionnent et soustraient des nombres décimaux avec de vraies tranches : dix se réunissent en une barre, et une barre se recoupe quand il en manque.',
      'يجمع الأطفال الأعداد العشرية ويطرحونها بشرائح ملموسة: تتحد عشر شرائح في قالب كامل، ويُقطع القالب من جديد عندما تنقص الشرائح.',
    ),
  },
];

export default templates;
