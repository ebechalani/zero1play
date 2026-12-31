import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'hunt-for-sums', engineId: 'number-hunt', group: 'math', preset: { rule: 'equal' },
    name: text('Hunt for sums', 'La chasse aux calculs', 'صَيْدُ الْمَسَائِل'),
    description: text(
      'A garden full of small sums. Children water all those that make the number on the sign, and they turn into flowers. Plus, minus, times and divided by, as you choose.',
      'Un jardin rempli de petits calculs. Les enfants arrosent tous ceux qui font le nombre du panneau, et ils deviennent des fleurs. Additions, soustractions, multiplications et divisions, à votre choix.',
      'حديقة مليئة بمسائل صغيرة. يسقي الأطفال كل مسألة ناتجها العدد المكتوب على اللوحة، فتصير زهرة. جمع وطرح وضرب وقسمة بحسب اختياركم.',
    ),
  },
  {
    id: 'everything-but', engineId: 'number-hunt', group: 'math', preset: { rule: 'not-equal' },
    name: text('Everything but this number', 'Tout sauf ce nombre', 'الْكُلُّ إِلَّا هٰذَا الْعَدَد'),
    description: text(
      'Nearly all sums in the garden make the same number. Children look for those that do not, so every single sum counts.',
      'Presque tous les calculs du jardin font le même nombre. Les enfants cherchent ceux qui ne le font pas : il faut donc bien calculer.',
      'كل المسائل تقريبًا تعطي العدد نفسه. يبحث الأطفال عن المسائل التي لا تعطيه، لذلك يحسبون كل واحدة منها.',
    ),
  },
  {
    id: 'hunt-for-multiples', engineId: 'number-hunt', group: 'math', preset: { rule: 'multiples' },
    name: text('Hunt for multiples', 'La chasse aux multiples', 'صَيْدُ الْمُضَاعَفَات'),
    description: text(
      'Children find the multiples of 2, 5 or 10 among many numbers, and later those of 7, 8, 9 or 12. You choose the times tables.',
      'Les enfants trouvent les multiples de 2, 5 ou 10 parmi beaucoup de nombres, puis ceux de 7, 8, 9 ou 12. Vous choisissez les tables.',
      'يجد الأطفال مضاعفات 2 أو 5 أو 10 بين أعداد كثيرة، ثم مضاعفات 7 أو 8 أو 9 أو 12. تختارون أنتم الجداول.',
    ),
  },
  {
    id: 'hunt-for-factors', engineId: 'number-hunt', group: 'math', preset: { rule: 'factors' },
    name: text('Hunt for factors', 'La chasse aux diviseurs', 'صَيْدُ الْقَوَاسِم'),
    description: text(
      'By which numbers can 24 be divided with nothing left over? Whoever tries another number sees what is left.',
      'Par quels nombres peut-on diviser 24 sans reste ? Avec un autre nombre, on voit ce qui reste.',
      'على أي أعداد يمكن أن نقسم 24 من دون باقٍ؟ من يجرّب عددًا آخر يرى ما يبقى.',
    ),
  },
  {
    id: 'hunt-for-primes', engineId: 'number-hunt', group: 'math', preset: { rule: 'primes' },
    name: text('Hunt for prime numbers', 'La chasse aux nombres premiers', 'صَيْدُ الْأَعْدَادِ الْأَوَّلِيَّة'),
    description: text(
      'Numbers that only 1 and they themselves divide. For every other number, children see the times table that it comes from.',
      'Des nombres divisibles seulement par 1 et par eux-mêmes. Pour chaque autre nombre, les enfants voient de quelle table il vient.',
      'أعداد لا تقبل القسمة إلا على 1 وعلى نفسها. أما كل عدد آخر فيرى الأطفال من أي جدول ضرب يأتي.',
    ),
  },
];

export default templates;
