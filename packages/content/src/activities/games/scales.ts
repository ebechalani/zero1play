import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'as-heavy-as', world: 'science-valley', template: 'keep-the-balance', ages: [4, 8], skills: ['weighing', 'compare-quantities', 'count-to-10'],
    title: text('Just as heavy', 'Aussi lourd que…', 'بِالْوَزْنِ نَفْسِه'),
    // From heavy to light. Each of them really weighs about two to four times as much as the next one.
    resources: ['backpack', 'pineapple', 'honey', 'apple', 'cookie', 'strawberry', 'cherry'],
  },
  {
    id: 'weigh-the-parcel', world: 'science-valley', template: 'how-heavy-is-it', ages: [8, 12], skills: ['weighing', 'mental-maths'],
    title: text('Weigh the parcel', 'Pesons le colis', 'لِنَزِنِ الطَّرْد'),
    resources: [],
  },
  {
    id: 'the-same-on-both-sides', world: 'number-kingdom', template: 'balance-the-numbers', ages: [6, 11], skills: ['weighing', 'addition-to-10', 'mental-maths'],
    title: text('The same on both sides', 'Pareil des deux côtés', 'الْجِهَتَانِ مُتَسَاوِيَتَان'),
    resources: [],
  },
];

export default games;
