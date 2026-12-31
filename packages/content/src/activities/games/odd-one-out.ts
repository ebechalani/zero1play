import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'who-does-not-belong', world: 'logic-lab', template: 'odd-one-out', ages: [4, 7], skills: ['matching', 'sort-by-attribute', 'reasoning'],
    title: text('Who does not belong?', 'Qui est l’intrus ?', 'مَنْ لَا يَنْتَمِي إِلَى الْبَقِيَّة؟'),
    resources: [
      'cow', 'horse', 'sheep', 'lion', 'elephant', 'giraffe', 'zebra', 'dog', 'cat', 'fish', 'whale', 'dolphin', 'octopus', 'crab', 'owl', 'parrot', 'bee', 'butterfly', 'frog', 'crocodile', 'bear',
      'apple', 'banana', 'orange', 'strawberry', 'grapes', 'pear', 'lemon', 'cherry', 'carrot', 'broccoli', 'eggplant', 'pepper', 'cake', 'cookie', 'cheese', 'bread',
      'car', 'bus', 'train', 'truck', 'fire-truck', 'tractor', 'bicycle', 'airplane', 'helicopter', 'boat',
      'drum', 'guitar', 'trumpet', 'piano', 'hat', 'shirt', 'shoe', 'socks', 'gloves', 'toothbrush', 'toothpaste', 'soap', 'towel', 'book', 'pencil', 'ruler', 'crayons', 'globe', 'cup', 'spoon', 'bed',
    ],
  },
  {
    id: 'the-odd-figure', world: 'logic-lab', template: 'odd-figure-out', ages: [5, 10], skills: ['observation', 'reasoning', 'spatial'],
    title: text('One is different', 'Une figure pas comme les autres', 'شَكْلٌ لَا يُشْبِهُ الْبَقِيَّة'),
    resources: [],
  },
  {
    id: 'three-can-fly', world: 'science-valley', template: 'odd-one-out', ages: [5, 9], skills: ['animal-features', 'animal-habitats', 'reasoning'],
    title: text('One animal is different', 'Un animal pas comme les autres', 'حَيَوَانٌ لَا يُشْبِهُ الْبَقِيَّة'),
    resources: [
      'owl', 'parrot', 'bee', 'butterfly', 'fish', 'whale', 'dolphin', 'octopus', 'cow', 'horse', 'sheep', 'goat', 'hen', 'chick', 'duck', 'dog', 'cat', 'lion', 'tiger', 'elephant', 'giraffe', 'zebra',
      'bear', 'fox', 'camel', 'monkey', 'penguin', 'rabbit', 'frog', 'snail', 'snake', 'crab', 'turtle', 'crocodile', 'ladybug',
    ],
    preset: { levels: { 1: { facts: ['movement'] }, 2: { facts: ['movement', 'habitat', 'covering'] }, 3: { facts: ['legs', 'covering', 'habitat', 'life', 'movement'] } } },
  },
];

export default games;
