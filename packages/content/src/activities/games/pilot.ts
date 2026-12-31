import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-soft-landing', world: 'science-valley', template: 'land-softly', ages: [6, 12], skills: ['forces'],
    title: text('A soft landing', 'Un atterrissage en douceur', 'هُبُوطٌ هَادِئ'),
    resources: [], background: 'bg-space',
  },
  {
    id: 'the-pull-of-the-planets', world: 'science-valley', template: 'past-the-planets', ages: [8, 12], skills: ['forces'],
    title: text('The pull of the planets', 'L’attraction des planètes', 'جَاذِبِيَّةُ الْكَوَاكِب'),
    resources: [], background: 'bg-space',
  },
  {
    id: 'the-little-submarine', world: 'science-valley', template: 'dive-with-the-submarine', ages: [7, 12], skills: ['forces'],
    title: text('The little submarine', 'Le petit sous-marin', 'الْغَوَّاصَةُ الصَّغِيرَة'),
    resources: [], background: 'bg-beach',
  },
];

export default games;
