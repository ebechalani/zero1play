import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'who-lives-next-door', world: 'number-kingdom', template: 'number-neighbours', ages: [4, 8], skills: ['number-order', 'number-recognition'],
    title: text('Who lives next door?', 'Qui habite à côté ?', 'مَنْ يَسْكُنُ بِجَانِبِنَا؟'),
    resources: [],
  },
  {
    id: 'jump-to-the-shell', world: 'number-kingdom', template: 'how-many-jumps', ages: [4, 8], skills: ['number-line', 'count-to-10', 'tens'],
    title: text('Jump to the shell', 'Hop, jusqu’au coquillage !', 'لِنَقْفِزْ إِلَى الصَّدَفَة'),
    resources: ['shell', 'fish', 'star'], background: 'bg-beach',
  },
  {
    id: 'the-long-ruler', world: 'number-kingdom', template: 'read-the-line', ages: [6, 10], skills: ['number-line', 'number-order'],
    title: text('The long ruler', 'La longue règle', 'الْمِسْطَرَةُ الطَّوِيلَة'),
    resources: [],
  },
  {
    id: 'plant-the-flag', world: 'number-kingdom', template: 'find-the-place', ages: [7, 11], skills: ['number-line', 'number-order'],
    title: text('Plant the flag', 'Plante le drapeau', 'لِنَغْرِسِ الْعَلَم'),
    resources: [],
  },
];

export default games;
