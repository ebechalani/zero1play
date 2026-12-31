import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'my-family', world: 'life-city', template: 'who-is-who', ages: [5, 8], skills: ['family'],
    title: text('My family', 'Ma famille', 'عَائِلَتِي'),
    resources: [],
  },
  {
    id: 'the-big-family', world: 'life-city', template: 'who-is-who', ages: [7, 11], skills: ['family'], level: 2,
    title: text('The big family', 'La grande famille', 'الْعَائِلَةُ الْكَبِيرَة'),
    resources: [],
    // The easiest level has uncles, aunts and cousins, too. Those without them are in "My family".
    preset: { levels: { 1: { circle: 'wide', choices: 2 } } },
  },
  {
    id: 'the-family-photo', world: 'life-city', template: 'find-the-relative', ages: [7, 12], skills: ['family'],
    title: text('The family photo', 'La photo de famille', 'صُورَةُ الْعَائِلَة'),
    resources: [],
  },
];

export default games;
