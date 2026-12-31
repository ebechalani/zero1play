import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-calendar', world: 'life-city', template: 'calendar', ages: [6, 11], skills: ['calendar'],
    title: text('The calendar', 'Le calendrier', 'التَّقْوِيم'),
    resources: [],
  },
];

export default games;
