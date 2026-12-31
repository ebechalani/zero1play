import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-garden-of-sums', world: 'number-kingdom', template: 'hunt-for-sums', ages: [6, 10], skills: ['addition-to-10', 'mental-maths'],
    title: text('The garden of sums', 'Le jardin des calculs', 'حَدِيقَةُ الْحِسَاب'),
    resources: [],
  },
  {
    id: 'not-this-number', world: 'number-kingdom', template: 'everything-but', ages: [7, 11], skills: ['mental-maths'],
    title: text('Not this number!', 'Pas ce nombre !', 'لَيْسَ هٰذَا الْعَدَد!'),
    resources: [],
  },
  {
    id: 'jumping-by-threes', world: 'number-kingdom', template: 'hunt-for-multiples', ages: [8, 12], skills: ['multiples', 'times-tables'],
    title: text('Jumping by threes', 'Sauts de trois en trois', 'نَقْفِزُ ثَلَاثَةً ثَلَاثَة'),
    // Every number in it is a jump of three, or several of them at once.
    resources: [], preset: { levels: { 1: { tables: [3] }, 2: { tables: [3, 6, 9] }, 3: { tables: [6, 9, 12] } } },
  },
  {
    id: 'who-divides-it', world: 'number-kingdom', template: 'hunt-for-factors', ages: [9, 12], skills: ['multiples', 'times-tables'],
    title: text('Who divides it?', 'Qui le divise ?', 'مَنْ يَقْسِمُهُ؟'),
    resources: [],
  },
  {
    id: 'the-lonely-numbers', world: 'number-kingdom', template: 'hunt-for-primes', ages: [10, 12], skills: ['primes', 'multiples'],
    title: text('The lonely numbers', 'Les nombres solitaires', 'الْأَعْدَادُ الْوَحِيدَة'),
    resources: [],
  },
];

export default games;
