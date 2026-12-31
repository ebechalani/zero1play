import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'what-time-is-it', world: 'life-city', template: 'read-the-clock', ages: [5, 9], skills: ['clock'],
    title: text('What time is it?', 'Quelle heure est-il ?', 'كَمِ السَّاعَة؟'),
    resources: [],
  },
  {
    id: 'turn-the-hands', world: 'life-city', template: 'set-the-clock', ages: [5, 10], skills: ['clock'],
    title: text('Turn the hands', 'Tourne les aiguilles', 'لِنُدِرِ الْعَقَارِب'),
    resources: [],
  },
  {
    id: 'time-flies', world: 'life-city', template: 'how-much-later', ages: [8, 12], skills: ['clock'],
    title: text('Time flies', 'Le temps passe vite', 'الْوَقْتُ يَمُرُّ سَرِيعًا'),
    resources: [],
  },
];

export default games;
