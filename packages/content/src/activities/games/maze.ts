import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-garden-maze', world: 'code-planet', template: 'find-the-way', ages: [4, 9], skills: ['finding-ways', 'plan-a-path'],
    title: text('The garden maze', 'Le labyrinthe du jardin', 'مَتَاهَةُ الْحَدِيقَة'),
    resources: [], preset: { walls: 'hedge' }, background: 'bg-forest',
  },
  {
    id: 'turn-left-turn-right', world: 'code-planet', template: 'left-right-forward', ages: [6, 11], skills: ['left-right', 'follow-commands'],
    title: text('Turn left, turn right', 'Tourne à gauche, tourne à droite', 'مَرَّةً يَسَارًا وَمَرَّةً يَمِينًا'),
    resources: [], background: 'bg-classroom',
  },
  {
    id: 'the-maze-at-night', world: 'code-planet', template: 'maze-at-night', level: 2, ages: [7, 12], skills: ['finding-ways', 'planning'],
    title: text('The maze at night', 'Le labyrinthe de la nuit', 'مَتَاهَةُ اللَّيْل'),
    resources: [], background: 'bg-space',
  },
];

export default games;
