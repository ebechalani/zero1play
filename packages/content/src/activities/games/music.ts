import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-music', world: 'creative-studio', template: 'music', ages: [3, 12], skills: ['melodies'],
    title: text('Make music', 'Joue de la musique', 'لِنَعْزِفِ الْمُوسِيقَى'),
    resources: [],
  },
];

export default games;
