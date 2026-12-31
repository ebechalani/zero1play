import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'play-mix', world: 'science-valley', template: 'mix', ages: [4, 10], skills: ['mixing-colours'],
    title: text('Mix the colours', 'Mélange les couleurs', 'لِنَمْزُجِ الْأَلْوَان'),
    resources: [],
  },
];

export default games;
