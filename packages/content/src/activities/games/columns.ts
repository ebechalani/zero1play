import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'tall-plus', world: 'number-kingdom', template: 'add-in-columns', ages: [7, 11], skills: ['written-sums'],
    title: text('Tall sums', 'Les grandes additions', 'نَجْمَعُ عَمُودِيًّا'),
    resources: [],
  },
  {
    id: 'tall-minus', world: 'number-kingdom', template: 'subtract-in-columns', ages: [7, 11], skills: ['written-sums'],
    title: text('Tall take-aways', 'Les grandes soustractions', 'نَطْرَحُ عَمُودِيًّا'),
    resources: [],
  },
  {
    id: 'tall-times', world: 'number-kingdom', template: 'multiply-in-columns', ages: [9, 12], skills: ['written-times', 'times-tables'],
    title: text('Tall times', 'Les grandes multiplications', 'نَضْرِبُ عَمُودِيًّا'),
    resources: [],
  },
];

export default games;
