import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-clock', world: 'life-city', template: 'clock', ages: [5, 10], skills: ['clock'],
    title: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
    resources: [],
  },
];

export default games;
