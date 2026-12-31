import { text } from '../../text.ts';
import type { TemplateDraft } from '../types.ts';

const templates: TemplateDraft[] = [
  {
    id: 'three-men', engineId: 'mill', group: 'strategy', preset: { levels: { 1: { board: 'three' }, 2: { board: 'three' }, 3: { board: 'three' } } },
    name: text('The little mill', 'Le petit moulin', 'الطَّاحُونَةُ الصَّغِيرَة'),
    description: text(
      'Three men’s morris: each player puts down three pieces, then slides them along the lines until three lie in a row. Short matches, against a friend on the screen or between two children.',
      'La marelle à trois pions : posez chacun trois pions, puis faites-les glisser le long des lignes jusqu’à en aligner trois. Des parties courtes, contre un ami à l’écran ou entre deux enfants.',
      'لكل لاعب ثلاث قطع: يضعها أولًا، ثم يحركها على الخطوط حتى تصطف الثلاث. مباريات قصيرة ضد صديق على الشاشة أو بين طفلين.',
    ),
  },
  {
    id: 'nine-mens-morris', engineId: 'mill', group: 'strategy',
    preset: { levels: { 1: { board: 'nine', friend: 'careless', shows: true }, 2: { board: 'nine', friend: 'attentive' }, 3: { board: 'nine', friend: 'strong' } } },
    name: text('The mill', 'Le jeu du moulin', 'لُعْبَةُ الطَّاحُونَة'),
    description: text(
      'Nine men’s morris, the whole game: three in a line close a mill and take a piece. The settings also offer a smaller board with six pieces each.',
      'Le jeu du moulin complet : trois pions alignés ferment un moulin et prennent un pion. Les réglages proposent aussi un plateau plus petit, avec six pions par joueur.',
      'اللعبة الكاملة بتسع قطع: ثلاث قطع على خط واحد تصنع طاحونة وتأخذ قطعة من الخصم. تتيح الإعدادات أيضًا لوحة أصغر بست قطع لكل لاعب.',
    ),
  },
];

export default templates;
