import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-paint', world: 'creative-studio', template: 'paint', ages: [3, 12], skills: ['drawing'],
    title: text('Paint', 'Dessine et peins', 'لِنَرْسُمْ وَنُلَوِّنْ'),
    resources: [],
  },
];

export default games;
