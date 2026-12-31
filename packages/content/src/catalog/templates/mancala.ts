import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'mancala', engineId: 'mancala', group: 'strategy', preset: {},
    name: text('Mancala', 'L’awalé', 'الْمَنْقَلَة'),
    description: text(
      'The old seed game of Africa, for one child against the friend on the screen or for two children. They count, plan ahead and harvest. You choose the size of the board and how many seeds there are.',
      'Le vieux jeu de graines d’Afrique, contre l’ami à l’écran ou entre deux enfants. On compte, on prévoit, on récolte. Vous choisissez la taille du plateau et le nombre de graines.',
      'لعبة البذور الأفريقية القديمة، ضد الصديق على الشاشة أو بين طفلين. يعدّ الأطفال ويخططون ويحصدون، ويمكنك اختيار حجم اللوحة وعدد البذور.',
    ),
  },
];

export default templates;
