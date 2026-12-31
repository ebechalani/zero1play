import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

/** Together their names begin with nearly every letter, in all three languages. */
const FIRST_LETTERS = [
  'apple', 'banana', 'orange', 'strawberry', 'grapes', 'lemon', 'pineapple', 'corn', 'milk', 'frog', 'tiger', 'dolphin', 'monkey', 'zebra', 'cloud', 'volcano', 'hand',
  'rocket', 'kite', 'paint-yellow', 'watermelon', 'cherry', 'carrot', 'bread', 'egg', 'ice-cream', 'owl', 'giraffe', 'fox', 'fish', 'sun', 'leaf', 'nose', 'umbrella',
  'printer', 'phone', 'robot', 'envelope', 'cat', 'elephant', 'bear', 'moon', 'house', 'tree', 'rabbit', 'snail', 'boat', 'duck',
];

const games: ActivitySeed[] = [
  {
    id: 'the-way-home', world: 'letter-forest', template: 'follow-the-path', ages: [3, 5], skills: ['letter-writing', 'mouse-drag'],
    title: text('The way home', 'Le chemin de la maison', 'الطَّرِيقُ إِلَى الْبَيْت'),
    resources: ['bee', 'flower', 'snail', 'house', 'boat', 'lighthouse', 'rabbit', 'carrot', 'rocket', 'moon', 'monkey', 'banana', 'car', 'castle'],
    preset: { lookLeft: ['bee', 'snail', 'rabbit'] },
  },
  {
    id: 'write-the-letters', world: 'letter-forest', template: 'trace-letters', ages: [5, 8], skills: ['letter-writing', 'letter-recognition'],
    title: text('Write the letters', 'J’écris les lettres', 'لِنَكْتُبِ الْحُرُوف'),
    resources: FIRST_LETTERS,
  },
  {
    id: 'write-the-capitals', world: 'letter-forest', template: 'trace-capitals', ages: [4, 7], skills: ['letter-writing', 'capitals'],
    title: text('Write the capitals', 'J’écris les majuscules', 'لِنَكْتُبِ الْحُرُوفَ الْكَبِيرَة'),
    resources: FIRST_LETTERS,
    languages: ['en', 'fr'],
  },
  {
    id: 'write-the-numbers', world: 'number-kingdom', template: 'trace-numbers', ages: [4, 7], skills: ['number-writing', 'number-recognition'],
    title: text('Write the numbers', 'J’écris les chiffres', 'لِنَكْتُبِ الْأَرْقَام'),
    resources: [],
  },
  {
    id: 'draw-the-shapes', world: 'creative-studio', template: 'trace-shapes', ages: [4, 7], skills: ['drawing', 'shapes'],
    title: text('Draw the shapes', 'Je dessine les formes', 'لِنَرْسُمِ الْأَشْكَال'),
    resources: [],
  },
];

export default games;
