import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-lamp-is-dark', world: 'robotics-factory', template: 'light-the-lamp', ages: [6, 10], skills: ['circuits', 'electricity'],
    title: text('The lamp is dark', 'La lampe est éteinte', 'الْمِصْبَاحُ مُطْفَأ'),
    resources: [],
  },
  {
    id: 'switches-and-lamps', world: 'robotics-factory', template: 'light-the-lamp', ages: [8, 12], level: 2, skills: ['circuits'],
    title: text('Switches and lamps', 'Interrupteurs et lampes', 'مَفَاتِيحُ وَمَصَابِيح'),
    resources: [],
  },
  {
    id: 'the-door-robot', world: 'robotics-factory', template: 'yes-no-gates', ages: [8, 12], skills: ['circuits', 'reasoning'],
    title: text('The door robot', 'Le robot portier', 'رُوبُوتُ الْأَبْوَاب'),
    resources: [],
  },
  {
    id: 'my-own-circuit', world: 'robotics-factory', template: 'build-a-circuit', ages: [7, 12], skills: ['circuits'],
    title: text('My own circuit', 'Mon circuit à moi', 'دَائِرَتِي الْكَهْرَبَائِيَّة'),
    resources: [],
  },
];

export default games;
