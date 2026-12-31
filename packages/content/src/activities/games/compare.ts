import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'who-has-more', world: 'number-kingdom', template: 'more-or-less', ages: [4, 6], skills: ['compare-quantities', 'count-to-10'],
    title: text('Who has more?', 'Qui en a le plus ?', 'مَنْ لَدَيْهِ أَكْثَر؟'),
    resources: ['strawberry', 'elephant', 'duck', 'bee', 'apple', 'cow', 'ladybug', 'fish', 'banana', 'rabbit'],
  },
  {
    id: 'the-hungry-sign', world: 'number-kingdom', template: 'bigger-smaller-equal', ages: [5, 9], skills: ['compare-quantities', 'number-order'],
    title: text('The hungry sign', 'Le signe gourmand', 'الْإِشَارَةُ الْجَائِعَة'),
    resources: [],
  },
  {
    id: 'two-by-two', world: 'number-kingdom', template: 'even-or-odd', ages: [6, 10], skills: ['even-odd'],
    title: text('Two by two', 'Deux par deux', 'اثْنَيْنِ اثْنَيْن'),
    resources: ['chick', 'rabbit', 'frog', 'penguin', 'cat', 'duck', 'sheep', 'bear'],
  },
];

export default games;
