import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'draughts', engineId: 'draughts', group: 'strategy', preset: { mode: 'game' },
    name: text('Draughts', 'Le jeu de dames', 'الدَّامَة'),
    description: text(
      'Hop over the pieces of the other side and take them, against a friend on the screen or between two children. It begins on a small board with a careless friend. You choose the board, the friend, whether taking is a must, and simple or international rules.',
      'Sauter par-dessus les pions adverses et les prendre, contre un ami à l’écran ou entre deux enfants. On commence sur un petit damier avec un ami distrait. Vous choisissez le damier, l’ami, la prise obligatoire ou non, et les règles simples ou internationales.',
      'القفز فوق أحجار الطرف الآخر وأخذها، ضد صديق على الشاشة أو بين طفلين. تبدأ اللعبة على لوحة صغيرة مع صديق شارد الذهن. يمكنك اختيار اللوحة ومستوى الصديق وإلزامية الأخذ، والقواعد البسيطة أو الدولية.',
    ),
  },
  {
    id: 'draughts-puzzle', engineId: 'draughts', group: 'strategy', preset: { mode: 'puzzle' },
    name: text('Draughts puzzles', 'Problèmes de dames', 'أَلْغَازُ الدَّامَة'),
    description: text(
      'Find the one way to take all the pieces in one go: three of them to begin with, then four or more, and at level 3 one piece has to be given away first. For planning several steps ahead. Can also be printed.',
      'Trouver le seul chemin qui prend tous les pions en un seul coup : trois d’abord, puis quatre ou plus ; au niveau 3, il faut donner un pion avant. Pour apprendre à prévoir plusieurs étapes. S’imprime aussi.',
      'إيجاد الطريق الوحيد لأخذ كل الأحجار بحركة واحدة: ثلاثة أحجار أولًا، ثم أربعة أو أكثر، وأخيرًا بعد إعطاء حجر. للتدرب على التخطيط لعدة خطوات. ويمكن طباعتها أيضًا.',
    ),
  },
];

export default templates;
