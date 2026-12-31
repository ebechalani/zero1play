import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'fly-through-the-alphabet', engineId: 'flight', group: 'language',
    preset: { mode: 'letters', levels: { 1: { rounds: 5, flags: 6 } } },
    name: text('Fly through the alphabet', 'Le vol de l’alphabet', 'رِحْلَةُ الْحُرُوف'),
    description: text(
      'Children steer a plane and collect the letters in the order of the alphabet of their language.',
      'Les enfants pilotent un avion et attrapent les lettres dans l’ordre de l’alphabet de leur langue.',
      'يقود الأطفال طائرة ويجمعون حروف لغتهم بترتيبها الهجائي.',
    ),
  },
  {
    id: 'fly-through-the-numbers', engineId: 'flight', group: 'math', preset: { mode: 'numbers' },
    name: text('Fly through the numbers', 'Le vol des nombres', 'رِحْلَةُ الْأَعْدَاد'),
    description: text(
      'Children fly from cloud to cloud and collect the numbers one after the other.',
      'Les enfants volent de nuage en nuage et attrapent les nombres un par un, dans l’ordre.',
      'يطير الأطفال من غيمة إلى غيمة ويجمعون الأعداد واحدًا بعد الآخر.',
    ),
  },
  {
    id: 'fly-in-steps', engineId: 'flight', group: 'math', preset: { mode: 'steps' },
    name: text('Fly in steps', 'Le vol par bonds', 'رِحْلَةُ الْقَفَزَات'),
    description: text(
      'Children count by 2, by 5, by 10 or backwards. You can also choose a times table.',
      'Les enfants comptent de 2 en 2, de 5 en 5, de 10 en 10 ou à rebours. Vous pouvez aussi choisir une table de multiplication.',
      'يعدّ الأطفال اثنين اثنين أو خمسة خمسة أو عشرة عشرة أو تنازليًا. ويمكن أيضًا اختيار جدول ضرب.',
    ),
  },
];

export default templates;
