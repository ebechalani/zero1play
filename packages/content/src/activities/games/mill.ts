import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-little-mill', world: 'game-garden', template: 'three-men', ages: [5, 9], skills: ['think-ahead'],
    title: text('The little mill', 'Le petit moulin', 'الطَّاحُونَةُ الصَّغِيرَة'),
    resources: [],
  },
  {
    id: 'the-mill-of-nine', world: 'game-garden', template: 'nine-mens-morris', ages: [8, 12], skills: ['think-ahead', 'planning'],
    title: text('The big mill', 'Le grand moulin', 'الطَّاحُونَةُ الْكَبِيرَة'),
    resources: [],
  },
  {
    id: 'a-very-old-game', world: 'discovery-world', template: 'nine-mens-morris', ages: [7, 12], skills: ['board-games', 'think-ahead'],
    preset: { levels: { 1: { board: 'six', friend: 'careless', shows: true }, 2: { board: 'six', friend: 'attentive' }, 3: { board: 'six', friend: 'strong' } }, history: true },
    title: text('A very old game', 'Un très vieux jeu', 'لُعْبَةٌ قَدِيمَةٌ جِدًّا'),
    resources: [],
  },
];

export default games;
