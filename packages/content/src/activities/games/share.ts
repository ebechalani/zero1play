import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-share', world: 'number-kingdom', template: 'share', ages: [5, 10], skills: ['sharing'],
    title: text('Share fairly', 'Partage équitable', 'لِنَتَقَاسَمْ بِالتَّسَاوِي'),
    resources: [],
  },
];

export default games;
