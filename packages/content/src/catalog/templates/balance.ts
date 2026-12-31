import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'roll-the-ball', engineId: 'balance', group: 'strategy', preset: { mode: 'roll' },
    name: text('Roll the ball', 'Fais rouler la bille', 'لِنُدَحْرِجِ الْكُرَة'),
    description: text(
      'Children tilt a wooden board and lead a ball past holes and walls to the flag. You choose the boards and the speed of the ball.',
      'Les enfants penchent un plateau en bois et guident une bille entre les trous et les murs jusqu’au drapeau. Vous choisissez les plateaux et la vitesse de la bille.',
      'يميل الأطفال لوحًا خشبيًا ويقودون كرة بين الحفر والجدران حتى تصل إلى العلم. ويمكنك اختيار الألواح وسرعة الكرة.',
    ),
  },
  {
    id: 'roll-in-order', engineId: 'balance', group: 'math', preset: { mode: 'numbers' },
    name: text('Roll in order', 'Roule dans l’ordre', 'نُدَحْرِجُ بِالتَّرْتِيب'),
    description: text(
      'Children roll a ball over 1, 2, 3 and so on. At the highest level they count in steps or backwards. You choose how to count and how many numbers there are.',
      'Les enfants font rouler une bille sur 1, 2, 3, et ainsi de suite. Au niveau le plus élevé, ils comptent par bonds ou à rebours. Vous choisissez la façon de compter et la quantité de nombres.',
      'يدحرج الأطفال كرة فوق 1 ثم 2 ثم 3 وهكذا. وفي أعلى مستوى يعدون بالقفز أو تنازليًا. ويمكنك اختيار طريقة العد وكمية الأعداد.',
    ),
  },
];

export default templates;
