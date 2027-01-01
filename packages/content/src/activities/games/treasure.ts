import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-warm-stones', world: 'discovery-world', template: 'warm-or-cold', ages: [4, 9], skills: ['reasoning', 'observation'],
    title: text('The warm stones', 'Les pierres qui chauffent', 'اَلْحِجَارَةُ الدَّافِئَة'),
    resources: ['key', 'compass', 'coin', 'fossil', 'fish', 'telescope', 'star', 'padlock'], background: 'bg-beach',
  },
  {
    id: 'the-pirates-map', world: 'discovery-world', template: 'read-the-map', ages: [6, 11], skills: ['maps'],
    title: text('The pirate’s map', 'La carte du pirate', 'خَرِيطَةُ الْقُرْصَان'),
    resources: ['coin', 'key', 'parrot', 'telescope', 'compass', 'hat', 'padlock', 'banana'], background: 'bg-beach',
  },
  {
    // The four directions at every level: first one of them, then two, and in the end the longest ways on the biggest map.
    id: 'north-east-south-west', world: 'discovery-world', template: 'read-the-map', level: 3, ages: [8, 12], skills: ['maps'],
    title: text('North, east, south, west', 'Nord, est, sud, ouest', 'شَمَال، شَرْق، جَنُوب، غَرْب'),
    preset: {
      levels: {
        1: { signs: 'compass', mapCols: 5, mapRows: 4, legs: 1 },
        2: { signs: 'compass', mapCols: 6, mapRows: 5, legs: 2 },
        3: { signs: 'compass', mapCols: 8, mapRows: 6, legs: 4 },
      },
    },
    resources: ['compass', 'telescope', 'tent', 'map', 'key', 'coin', 'fossil', 'globe'], background: 'bg-jungle',
  },
  {
    id: 'step-by-step', world: 'code-planet', template: 'follow-the-steps', ages: [5, 9], skills: ['follow-commands', 'sequencing-commands'],
    title: text('Step by step', 'Pas à pas', 'خُطْوَةً خُطْوَة'),
    resources: ['battery', 'key', 'ball', 'star', 'cherry', 'gear', 'ice-cream', 'cookie'], background: 'bg-beach',
  },
];

export default games;
