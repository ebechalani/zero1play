import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'my-first-keys', world: 'computer-island', template: 'press-any-key', ages: [3, 5], skills: ['keyboard-letters', 'letter-recognition'],
    title: text('My first keys', 'Mes premières touches', 'مَفَاتِيحِي الْأُولَى'),
    // At least one picture for nearly every letter in all three languages. The best known ones come first.
    resources: [
      'cat', 'ball', 'dog', 'apple', 'sun', 'house', 'cow', 'fish', 'monkey', 'elephant', 'lion', 'rabbit', 'zebra', 'bee', 'butterfly', 'duck',
      'umbrella', 'ice-cream', 'egg', 'orange', 'tiger', 'snake', 'giraffe', 'kite', 'key', 'nose', 'hand', 'leaf', 'whale', 'volcano', 'robot',
      'penguin', 'turtle', 'frog', 'horse', 'sheep', 'dolphin', 'owl', 'bear', 'camel', 'fox', 'lemon', 'grapes', 'cloud', 'phone', 'chick', 'printer',
      'usb-key', 'envelope', 'paint-yellow',
    ],
  },
  {
    id: 'raining-letters', world: 'computer-island', template: 'catch-the-letters', ages: [4, 9], skills: ['keyboard-letters', 'letter-recognition'],
    title: text('Raining letters', 'Une pluie de lettres', 'مَطَرُ الْحُرُوف'),
    resources: [],
  },
  {
    id: 'type-the-animals', world: 'computer-island', template: 'type-the-words', ages: [6, 11], skills: ['typing-words', 'spelling'],
    title: text('Type the animals', 'Écris les animaux', 'لِنَكْتُبْ أَسْمَاءَ الْحَيَوَانَات'),
    resources: [
      'cat', 'dog', 'cow', 'hen', 'duck', 'goat', 'horse', 'sheep', 'rabbit', 'donkey', 'chick', 'bee', 'owl', 'frog', 'snail', 'parrot', 'butterfly',
      'lion', 'bear', 'fox', 'tiger', 'zebra', 'monkey', 'camel', 'snake', 'giraffe', 'elephant', 'penguin', 'crocodile', 'fish', 'whale', 'crab',
      'turtle', 'octopus', 'dolphin',
    ],
  },
  {
    id: 'a-page-of-my-own', world: 'computer-island', template: 'write-freely', ages: [5, 12], skills: ['typing-words'],
    title: text('A page of my own', 'Ma page à moi', 'صَفْحَتِي الْخَاصَّة'),
    resources: [],
  },
  {
    id: 'rolling-dice', world: 'number-kingdom', template: 'count-the-dice', ages: [4, 8], skills: ['count-to-5', 'count-to-10', 'number-recognition'],
    title: text('Rolling dice', 'Les dés volants', 'أَحْجَارُ النَّرْدِ الطَّائِرَة'),
    resources: [],
  },
];

export default games;
