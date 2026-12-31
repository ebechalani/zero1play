import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'two-farms', world: 'logic-lab', template: 'spot-the-difference', ages: [4, 8], skills: ['observation'],
    title: text('Two farms', 'Deux fermes', 'مَزْرَعَتَان'),
    resources: [
      'cow', 'horse', 'sheep', 'hen', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat', 'tractor', 'tree', 'house', 'flower', 'mushroom',
      'butterfly', 'bee', 'cloud', 'kite', 'balloon', 'airplane', 'bg-farm', 'bg-valley',
    ],
  },
  {
    // Every other picture takes place in space. Who belongs there and who belongs into the sea, the game knows by itself.
    id: 'almost-the-same', world: 'logic-lab', template: 'spot-the-difference', ages: [5, 10], skills: ['observation'],
    title: text('Almost the same', 'Presque pareilles', 'مُتَشَابِهَتَانِ تَقْرِيبًا'),
    resources: ['fish', 'whale', 'octopus', 'turtle', 'crab', 'dolphin', 'rocket', 'planet', 'moon', 'star', 'telescope', 'earth', 'robot', 'antenna', 'drone', 'bg-underwater', 'bg-space'],
  },
  {
    id: 'the-magnifying-glass', world: 'logic-lab', template: 'find-the-detail', ages: [4, 9], skills: ['observation'],
    title: text('The magnifying glass', 'La loupe', 'الْعَدَسَةُ الْمُكَبِّرَة'),
    resources: [
      'teddy-bear', 'ball', 'drum', 'guitar', 'book', 'globe', 'clock', 'chair', 'lamp', 'umbrella', 'backpack', 'cat', 'dog', 'cake', 'cup', 'hat', 'kite', 'balloon', 'butterfly',
      'bg-classroom', 'bg-studio',
    ],
  },
  {
    id: 'explorers-eyes', world: 'discovery-world', template: 'spot-the-difference', ages: [6, 11], level: 2, skills: ['observation', 'animals-of-the-world'],
    title: text('Explorers’ eyes', 'Des yeux d’explorateur', 'عُيُونُ الْمُسْتَكْشِفِين'),
    resources: ['lion', 'elephant', 'giraffe', 'monkey', 'zebra', 'tiger', 'crocodile', 'snake', 'camel', 'parrot', 'helicopter', 'butterfly', 'bee', 'tent', 'tree', 'mushroom', 'airplane', 'sun', 'bg-jungle', 'bg-desert'],
  },
];

export default games;
