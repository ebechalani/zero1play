import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'join-the-next-dot', engineId: 'dots', group: 'logic', preset: { mode: 'next' },
    name: text('Follow the glowing dots', 'Suis les points qui brillent', 'لِنَتْبَعِ النِّقَاطَ الْمُضِيئَة'),
    description: text(
      'One dot glows after the other. Children touch them until a picture appears. They need neither numbers nor letters.',
      'Les points brillent l’un après l’autre. Les enfants les touchent jusqu’à ce qu’une image apparaisse, sans connaître ni nombres ni lettres.',
      'تضيء النقاط واحدة بعد الأخرى، ويلمسها الأطفال حتى تظهر صورة. لا يحتاجون إلى أعداد ولا إلى حروف.',
    ),
  },
  {
    id: 'join-the-numbers', engineId: 'dots', group: 'math', preset: { mode: 'numbers' },
    name: text('Dot to dot with numbers', 'Points à relier avec des nombres', 'لِنَصِلِ الْأَعْدَاد'),
    description: text(
      'Children join 1, 2, 3 … up to 26 in the right order, and a picture appears.',
      'Les enfants relient 1, 2, 3… jusqu’à 26 dans l’ordre, et une image apparaît.',
      'يصل الأطفال بين 1، 2، 3… حتى 26 بالترتيب، فتظهر صورة.',
    ),
  },
  {
    id: 'join-the-letters', engineId: 'dots', group: 'language', preset: { mode: 'letters' },
    name: text('Dot to dot with letters', 'Points à relier avec des lettres', 'لِنَصِلِ الْحُرُوف'),
    description: text(
      'Children join the letters in the order of the alphabet of their own language.',
      'Les enfants relient les lettres dans l’ordre de l’alphabet de leur langue.',
      'يصل الأطفال بين الحروف بترتيب حروف الهجاء في لغتهم.',
    ),
  },
  {
    id: 'join-in-steps', engineId: 'dots', group: 'math', preset: { mode: 'steps' },
    name: text('Dot to dot in steps', 'Points à relier par bonds', 'لِنَصِلِ النِّقَاطَ بِالْقَفْز'),
    description: text(
      'The numbers go up by 2, 3, 5 or 10, or count backwards. This prepares for the times tables.',
      'Les nombres avancent de 2, 3, 5 ou 10, ou bien à rebours. Une préparation aux tables de multiplication.',
      'تزيد الأعداد 2 أو 3 أو 5 أو 10 في كل مرة، أو تتناقص. يمهّد هذا لجداول الضرب.',
    ),
  },
];

export default templates;
