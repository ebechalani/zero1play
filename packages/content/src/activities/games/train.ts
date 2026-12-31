import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-little-train', world: 'logic-lab', template: 'build-the-train', ages: [4, 8], skills: ['visual-memory', 'observation'],
    title: text('The little train', 'Le petit train', 'الْقِطَارُ الصَّغِير'),
    resources: [],
  },
  {
    id: 'the-zoo-train', world: 'letter-forest', template: 'the-loaded-train', ages: [4, 8], skills: ['listening-vocabulary', 'visual-memory'],
    title: text('The zoo train', 'Le train du zoo', 'قِطَارُ حَدِيقَةِ الْحَيَوَانَات'),
    resources: ['lion', 'elephant', 'giraffe', 'monkey', 'zebra', 'tiger', 'bear', 'crocodile', 'camel', 'penguin', 'snake', 'fox'],
  },
  {
    id: 'all-aboard', world: 'life-city', template: 'build-the-train', ages: [7, 11], level: 3, skills: ['visual-memory', 'where-things-are'],
    title: text('All aboard!', 'En voiture !', 'هَيَّا إِلَى الْقِطَار!'),
    resources: [],
    // Older children turn the train around from the beginning.
    preset: {
      levels: {
        1: { first: 3, last: 4, shed: 6, similar: true, tasks: ['same', 'backwards'], rounds: 4 },
        2: { first: 4, last: 5, shed: 7, similar: true, tasks: ['same', 'neighbours', 'backwards'], rounds: 4 },
        3: { first: 5, last: 6, shed: 8, similar: true, tasks: ['same', 'neighbours', 'backwards'], rounds: 6 },
      },
    },
  },
];

export default games;
