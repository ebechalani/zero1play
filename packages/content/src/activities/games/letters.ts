import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-letter-is-missing', world: 'letter-forest', template: 'the-missing-letter', ages: [5, 9], skills: ['spelling', 'letter-recognition'],
    title: text('A letter is missing', 'Il manque une lettre', 'حَرْفٌ نَاقِص'),
    resources: [
      'cat', 'dog', 'cow', 'hen', 'duck', 'goat', 'horse', 'sheep', 'rabbit', 'donkey', 'chick', 'bee', 'owl', 'frog', 'snail', 'parrot', 'butterfly',
      'lion', 'bear', 'fox', 'tiger', 'zebra', 'monkey', 'camel', 'snake', 'giraffe', 'elephant', 'penguin', 'crocodile', 'fish', 'whale', 'crab',
      'turtle', 'octopus', 'dolphin', 'ladybug',
    ],
  },
  {
    id: 'the-flower-word', world: 'letter-forest', template: 'guess-the-word', ages: [7, 12], skills: ['spelling', 'reading-words'],
    title: text('The flower word', 'Le mot en fleurs', 'كَلِمَةُ الْأَزْهَار'),
    // Names of letters only, in all three languages.
    resources: [
      'sun', 'moon', 'star', 'cloud', 'rain', 'tree', 'flower', 'mushroom', 'mountain', 'apple', 'banana', 'lemon', 'cherry', 'carrot', 'bread', 'cheese',
      'honey', 'cat', 'horse', 'bee', 'butterfly', 'ladybug', 'snail', 'frog', 'owl', 'house', 'key', 'clock', 'umbrella', 'book', 'ball', 'drum',
      'guitar', 'boat', 'train', 'bus',
    ],
  },
  {
    id: 'where-is-the-m', world: 'letter-forest', template: 'letter-in-the-word', ages: [5, 8], skills: ['letter-recognition', 'first-sounds'],
    title: text('Letters on balloons', 'Des lettres en ballon', 'حُرُوفٌ عَلَى الْبَالُونَات'),
    resources: [
      'cat', 'dog', 'cow', 'hen', 'duck', 'goat', 'horse', 'sheep', 'rabbit', 'chick', 'bee', 'owl', 'frog', 'snail', 'parrot', 'butterfly', 'lion', 'bear',
      'fox', 'tiger', 'zebra', 'monkey', 'giraffe', 'elephant', 'fish', 'whale', 'dolphin', 'ladybug', 'apple', 'banana', 'orange', 'strawberry', 'grapes',
      'pear', 'lemon', 'cherry', 'carrot', 'tomato', 'corn', 'cheese', 'bread', 'honey', 'sun', 'moon', 'star', 'cloud', 'tree', 'flower', 'leaf', 'mushroom',
      'house', 'key', 'book', 'ball', 'shoe', 'hat',
    ],
  },
  {
    id: 'word-builder', world: 'letter-forest', template: 'build-the-word', ages: [5, 10], skills: ['spelling', 'reading-words'],
    title: text('Word builders', 'Les bâtisseurs de mots', 'بُنَاةُ الْكَلِمَات'),
    resources: [
      'cat', 'dog', 'cow', 'hen', 'duck', 'goat', 'horse', 'rabbit', 'bee', 'owl', 'frog', 'snail', 'lion', 'bear', 'fox', 'tiger', 'monkey', 'elephant',
      'butterfly', 'dolphin', 'octopus', 'turtle', 'giraffe', 'apple', 'banana', 'orange', 'pear', 'lemon', 'cherry', 'carrot', 'tomato', 'broccoli',
      'strawberry', 'pineapple', 'bread', 'egg', 'milk', 'sun', 'moon', 'star', 'cloud', 'tree', 'flower', 'mushroom', 'house', 'bed', 'key', 'cup', 'hat',
      'umbrella', 'book', 'ball', 'bus', 'car', 'boat', 'airplane',
    ],
  },
  {
    id: 'far-away-words', world: 'discovery-world', template: 'guess-the-word', ages: [8, 12], skills: ['spelling', 'reading-words'], level: 2,
    title: text('Far-away words', 'Des mots de loin', 'كَلِمَاتٌ مِنْ بَعِيد'),
    resources: [
      'elephant', 'giraffe', 'lion', 'monkey', 'crocodile', 'camel', 'parrot', 'penguin', 'whale', 'dolphin', 'octopus', 'turtle', 'crab', 'tiger', 'snake',
      'mountain', 'volcano', 'pyramid', 'lighthouse', 'castle', 'tent', 'cedar', 'map', 'compass',
    ],
  },
];

export default games;
