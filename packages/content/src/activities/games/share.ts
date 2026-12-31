import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-fair-share', world: 'number-kingdom', template: 'share-fairly', ages: [4, 8], skills: ['sharing', 'count-to-20'],
    title: text('A fair share', 'À parts égales', 'لِكُلِّ وَاحِدٍ مِثْلُ الْآخَر'),
    resources: ['cookie', 'strawberry', 'apple', 'ball', 'cherry', 'pencil', 'orange', 'balloon'],
    // Nobody has a birthday here. That is another game.
    preset: { levels: { 3: { wishes: 'none' } } },
  },
  {
    id: 'how-many-does-each-get', world: 'number-kingdom', template: 'how-many-for-each', ages: [7, 11], skills: ['sharing', 'mental-maths'],
    title: text('How many does each one get?', 'Combien chacun en reçoit-il ?', 'كَمْ يَأْخُذُ كُلُّ وَاحِد؟'),
    resources: ['cookie', 'strawberry', 'ball', 'star', 'cherry', 'pencil', 'lemon', 'apple'],
  },
  {
    id: 'the-birthday-table', world: 'life-city', template: 'share-fairly', level: 2, ages: [6, 10], skills: ['sharing', 'compare-quantities'],
    title: text('The birthday table', 'La table d’anniversaire', 'طَاوِلَةُ عِيدِ الْمِيلَاد'),
    resources: ['cookie', 'strawberry', 'ice-cream', 'balloon', 'cake', 'cherry', 'orange'],
    preset: { levels: { 1: { wishes: 'birthday' }, 2: { wishes: 'birthday', friends: 4 }, 3: { wishes: 'birthday' } } },
  },
  {
    id: 'special-wishes', world: 'number-kingdom', template: 'share-fairly', level: 2, ages: [7, 11], skills: ['sharing', 'compare-quantities'],
    title: text('Special wishes', 'Des souhaits particuliers', 'طَلَبَاتٌ خَاصَّة'),
    resources: ['cookie', 'strawberry', 'orange', 'cherry', 'cake', 'lemon', 'apple'],
    // Two more, twice as many or fewer than the others: a wish in every round of every level.
    preset: { levels: { 1: { wishes: 'all', most: 12 }, 2: { wishes: 'all', friends: 4 }, 3: { wishes: 'all' } } },
  },
];

export default games;
