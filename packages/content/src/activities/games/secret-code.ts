import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-secret-lock', world: 'digital-heroes', template: 'open-the-lock', ages: [6, 12], skills: ['secret-codes', 'reasoning'],
    title: text('The secret lock', 'La serrure secrète', 'الْقُفْلُ السِّرِّيّ'),
    resources: ['cat', 'teddy-bear', 'cake', 'robot', 'rabbit', 'parrot'],
  },
  {
    // Every level only tells how many signs are right, and on the last one a sign can come twice.
    id: 'the-clever-lock', world: 'logic-lab', template: 'open-the-lock', level: 3, ages: [9, 12], skills: ['reasoning', 'planning'],
    title: text('The clever lock', 'La serrure maligne', 'الْقُفْلُ الذَّكِيّ'),
    preset: {
      levels: {
        1: { tells: 'count', places: 3, signs: 5 },
        2: { tells: 'count', places: 4, signs: 6 },
        3: { tells: 'count', places: 4, signs: 6, repeats: true },
      },
    },
    resources: ['owl', 'telescope', 'fossil', 'globe', 'star', 'rocket'],
  },
  {
    id: 'higher-or-lower', world: 'number-kingdom', template: 'guess-my-number', ages: [6, 11], skills: ['number-order', 'number-line'],
    title: text('Higher or lower?', 'Plus grand ou plus petit ?', 'أَكْبَرُ أَمْ أَصْغَر؟'),
    resources: [],
  },
];

export default games;
