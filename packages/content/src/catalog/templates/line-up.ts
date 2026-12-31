import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'three-in-a-row', engineId: 'line-up', group: 'strategy', preset: { mode: 'three' },
    name: text('Three in a row', 'Trois en ligne', 'ثَلَاثَةٌ فِي صَفّ'),
    description: text(
      'Noughts and crosses, against a friend on the screen or between two children. Who fills a row of three first?',
      'Le morpion, contre un ami à l’écran ou entre deux enfants. Qui complète en premier une ligne de trois ?',
      'لعبة إكس أو، ضد صديق على الشاشة أو بين طفلين. من يكمل صفًا من ثلاث قطع أولًا؟',
    ),
  },
  {
    id: 'four-in-a-row', engineId: 'line-up', group: 'strategy', preset: { mode: 'four' },
    name: text('Four in a row', 'Quatre en ligne', 'أَرْبَعَةٌ فِي صَفّ'),
    description: text(
      'Pieces fall into columns, and four in a row win: across, upwards or on a slope. Against a friend on the screen or between two children.',
      'Les pions tombent dans des colonnes, et quatre pions alignés gagnent : à l’horizontale, à la verticale ou en diagonale. Contre un ami à l’écran ou entre deux enfants.',
      'تسقط القطع في أعمدة، ويفوز من يصف أربع قطع أفقيًا أو عموديًا أو قطريًا. ضد صديق على الشاشة أو بين طفلين.',
    ),
  },
];

export default templates;
