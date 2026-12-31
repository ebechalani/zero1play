import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const IN_ON_UNDER = ['in', 'on', 'under'];

const games: ActivitySeed[] = [
  {
    id: 'where-is-the-cat', world: 'life-city', template: 'where-is-it', ages: [3, 6], skills: ['where-things-are'],
    title: text('Where is the cat?', 'Où est le chat ?', 'أَيْنَ الْقِطَّة؟'),
    resources: ['cat', 'dog', 'rabbit', 'hen', 'chick', 'duck'],
    // The cat of the title comes first.
    rules: { shuffle: false },
  },
  {
    id: 'tidy-up', world: 'life-city', template: 'put-it-there', ages: [3, 7], skills: ['where-things-are'],
    title: text('Tidy up!', 'On range !', 'لِنُرَتِّبِ الْغُرْفَة'),
    resources: ['ball', 'teddy-bear', 'book', 'hat', 'shoe', 'cup', 'drum', 'umbrella'],
  },
  {
    id: 'left-hand-right-hand', world: 'life-city', template: 'left-or-right', ages: [5, 9], skills: ['where-things-are'],
    title: text('Left hand, right hand', 'Main gauche, main droite', 'يَدٌ يُسْرَى وَيَدٌ يُمْنَى'),
    resources: [],
  },
  {
    // The three smallest words at every level: first one thing, then two, and then without pictures on the answers.
    id: 'in-on-under', world: 'letter-forest', template: 'where-is-it', ages: [3, 6], skills: ['where-things-are'],
    title: text('In, on, under', 'Dans, sur, sous', 'فِي، عَلَى، تَحْتَ'),
    resources: ['book', 'backpack', 'pencil', 'scissors', 'crayons', 'desk-bell'],
    preset: {
      levels: {
        2: { places: IN_ON_UNDER, choices: 4, rounds: 6 },
        3: { places: IN_ON_UNDER, two: false, choices: 4, pictures: false, rounds: 6 },
      },
    },
  },
];

export default games;
