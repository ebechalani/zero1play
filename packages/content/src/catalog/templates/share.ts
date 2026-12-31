import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'share-fairly', engineId: 'share', group: 'math', preset: { mode: 'deal' },
    name: text('Share fairly', 'On partage !', 'نَتَقَاسَمُ بِعَدْل'),
    description: text(
      'Children deal things out to friends at a table until it is fair. Later something is left over for the jar, and a birthday child gets some more.',
      'Les enfants distribuent des objets à des amis assis à table, jusqu’à ce que le partage soit juste. Ensuite, le reste va dans un bocal, et l’enfant qui fête son anniversaire en reçoit un peu plus.',
      'يوزع الأطفال الأشياء على أصدقاء حول طاولة حتى تصبح القسمة عادلة. ثم يوضع الباقي في مرطبان، ويأخذ صاحب عيد الميلاد أكثر من غيره.',
    ),
  },
  {
    id: 'how-many-for-each', engineId: 'share', group: 'math',
    preset: { mode: 'how-many', levels: { 1: { most: 12 }, 2: { most: 24 }, 3: { most: 50 } } },
    name: text('How many for each?', 'Combien pour chacun ?', 'كَمْ لِكُلِّ وَاحِد؟'),
    description: text(
      'Children say first how many each friend gets and how many are left over. Then everything is dealt out, and they see whether it is right. At level 3 the division is written as well.',
      'Les enfants disent d’abord combien chaque ami en reçoit et combien il en reste. Puis tout est distribué, et ils voient si c’est juste. Au niveau 3, la division est aussi écrite.',
      'يحدد الأطفال أولًا حصة كل صديق وما يبقى. ثم توزع الأشياء فيرون هل الجواب صحيح. وفي المستوى الثالث تكتب عملية القسمة أيضًا.',
    ),
  },
];

export default templates;
