import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'where-is-it', engineId: 'where', group: 'language', preset: { mode: 'name' },
    name: text('Where is it?', 'Où est-ce ?', 'أَيْنَ الْمَكَان؟'),
    description: text(
      'Something hides in, on, under or behind a piece of furniture, and children choose the words that say where it is.',
      'Quelque chose se cache dans, sur, sous ou derrière un meuble, et les enfants choisissent les mots qui disent où.',
      'يختبئ شيء في قطعة أثاث أو فوقها أو تحتها أو خلفها، ويختار الأطفال الكلمات التي تحدد مكانه.',
    ),
  },
  {
    id: 'put-it-there', engineId: 'where', group: 'language',
    // Every round has several things to put away, so there are fewer rounds.
    preset: { mode: 'put', levels: { 1: { rounds: 4 }, 2: { rounds: 4 }, 3: { rounds: 5 } } },
    name: text('Put it there', 'Mets-le à sa place', 'كُلُّ شَيْءٍ فِي مَكَانِه'),
    description: text(
      'Children listen to where something belongs and drag it there: under the table, behind the tree, on the robot’s left.',
      'Les enfants écoutent où va un objet et l’y déposent : sous la table, derrière l’arbre, à la gauche du robot.',
      'يستمع الأطفال إلى مكان الشيء ويسحبونه إليه: تحت الطاولة، خلف الشجرة، عن يسار الروبوت.',
    ),
  },
  {
    id: 'left-or-right', engineId: 'where', group: 'logic', preset: { mode: 'hands' },
    name: text('Left or right?', 'Gauche ou droite ?', 'يَسَارٌ أَمْ يَمِين؟'),
    description: text(
      'Children tell left hands from right hands: seen from the back or the palm, turned around, or raised by a robot that looks at them.',
      'Les enfants distinguent la main gauche de la main droite : vue de dos ou de paume, tournée, ou levée par un robot qui les regarde.',
      'يميز الأطفال اليد اليسرى من اليد اليمنى: من الظهر أو من الباطن، أو مقلوبة، أو مرفوعة من روبوت ينظر إليهم.',
    ),
  },
];

export default templates;
