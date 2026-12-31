import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    // The first picture waits at the end of the way, the others lie beside it.
    id: 'where-does-the-robot-end', world: 'code-planet', template: 'follow-the-arrows', ages: [5, 9], skills: ['follow-commands'], preset: { itemId: 'battery' },
    title: text('Where does the way end?', 'Où finit le chemin ?', 'أَيْنَ يَنْتَهِي الطَّرِيق؟'),
    resources: ['gift'],
  },
  {
    id: 'left-turn-right-turn', world: 'code-planet', template: 'follow-the-turns', ages: [7, 11], skills: ['left-right', 'follow-commands'], preset: { itemId: 'battery' },
    title: text('Left turn, right turn', 'Tourne à gauche, tourne à droite', 'نَنْعَطِفُ يَسَارًا وَيَمِينًا'),
    resources: ['rocket'], background: 'bg-forest',
  },
  {
    // `again-and-again` is the older game with a repeat block on a string.
    id: 'round-and-round', world: 'code-planet', template: 'repeat-it', ages: [8, 12], skills: ['loops', 'planning'],
    title: text('Round and round', 'Ça tourne et ça tourne', 'تَدُورُ وَتَدُور'),
    resources: ['star'],
  },
];

export default games;
