import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'mix-the-paint', engineId: 'mix', group: 'science', preset: { medium: 'paint' },
    name: text('Mix the paint', 'Mélange la peinture', 'لِنَمْزُجِ الطِّلَاء'),
    description: text(
      'Children mix drops of paint until a chameleon has the colour of its pot. First two colours make a third one, later the number of drops counts, with white and black, too. You choose how many drops a colour needs at most.',
      'Les enfants mélangent des gouttes de peinture jusqu’à ce qu’un caméléon ait la couleur de son pot. D’abord, deux couleurs en donnent une troisième ; ensuite, le nombre de gouttes compte, avec du blanc et du noir. Vous choisissez le nombre maximal de gouttes.',
      'يمزج الأطفال قطرات من الطلاء حتى تأخذ الحرباء لون وعائها. في البداية يعطي لونان لونًا ثالثًا، ثم يصبح عدد القطرات مهمًا، مع الأبيض والأسود أيضًا. يمكنكم اختيار أكبر عدد من القطرات في اللون الواحد.',
    ),
  },
  {
    id: 'mix-the-light', engineId: 'mix', group: 'science',
    preset: { medium: 'light', levels: { 1: { rounds: 5 } } },
    name: text('Mix the light', 'Mélange la lumière', 'لِنَمْزُجِ الضَّوْء'),
    description: text(
      'Three spotlights, red, green and blue, shine on a little theatre, and where they meet, new colours appear. Children discover that all three together make white. You choose how many steps of brightness each spotlight has.',
      'Trois projecteurs, un rouge, un vert et un bleu, éclairent un petit théâtre. Là où ils se croisent naissent de nouvelles couleurs. Les enfants découvrent que les trois ensemble donnent du blanc. Vous choisissez le nombre de degrés de luminosité.',
      'ثلاثة أضواء، أحمر وأخضر وأزرق، تنير مسرحًا صغيرًا، وحيث تلتقي تظهر ألوان جديدة. يكتشف الأطفال أن الأضواء الثلاثة معًا تعطي الأبيض. يمكنكم اختيار عدد درجات السطوع.',
    ),
  },
];

export default templates;
