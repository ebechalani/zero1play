import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-where', world: 'life-city', template: 'where', ages: [3, 8], skills: ['where-things-are'],
    title: text('Where is it?', 'Où est-ce ?', 'أَيْنَ هُوَ؟'),
    resources: [],
  },
];

export default games;
