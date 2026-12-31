import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'where-does-the-rain-come-from', world: 'science-valley', template: 'the-journey-of-water', ages: [5, 10], skills: ['water', 'weather'],
    title: text('Where does the rain come from?', 'D’où vient la pluie ?', 'مِنْ أَيْنَ يَأْتِي الْمَطَر؟'),
    resources: [], background: 'bg-valley',
  },
  {
    id: 'a-boat-climbs-the-hill', world: 'science-valley', template: 'the-canal-lock', ages: [6, 11], skills: ['machines', 'reasoning'],
    title: text('A boat climbs the hill', 'Un bateau grimpe la colline', 'قَارِبٌ يَصْعَدُ التَّلَّة'),
    resources: [], background: 'bg-valley',
  },
  {
    id: 'light-for-the-town', world: 'science-valley', template: 'power-for-the-town', ages: [7, 12], skills: ['energy'],
    title: text('Light for the town', 'De la lumière pour la ville', 'نُورٌ لِلْمَدِينَة'),
    resources: [], background: 'bg-city',
  },
];

export default games;
