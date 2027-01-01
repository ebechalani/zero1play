import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'the-little-crane', world: 'robotics-factory', template: 'build-like-the-plan', ages: [4, 7], skills: ['machines', 'spatial'],
    title: text('The little crane', 'La petite grue', 'الرَّافِعَةُ الصَّغِيرَة'),
    resources: ['robot', 'gear', 'light-bulb', 'wheel', 'battery', 'rocket', 'car', 'drone'],
  },
  {
    id: 'the-crane-driver', world: 'robotics-factory', template: 'build-like-the-plan', ages: [6, 11], level: 2, skills: ['machines', 'plan-a-path', 'spatial'],
    title: text('At the controls', 'Aux commandes', 'فِي مَقْعَدِ الْقِيَادَة'),
    // Larger yards than the little crane has, and posts from the beginning.
    preset: { levels: { 1: { cols: 4, rows: 3, things: 3, posts: 2 }, 2: { cols: 5, rows: 4, things: 5, posts: 3 }, 3: { cols: 6, rows: 4, things: 7, posts: 5, rounds: 3 } } },
    resources: ['truck', 'motor', 'tractor', 'robot-arm', 'helicopter', 'magnet', 'train', 'antenna', 'fire-truck', 'screwdriver'],
  },
  {
    id: 'tidy-the-shelves', world: 'life-city', template: 'build-like-the-plan', ages: [5, 9], skills: ['where-things-are', 'daily-life'],
    title: text('Tidy the shelves', 'Range les étagères', 'لِنُرَتِّبِ الرُّفُوف'),
    resources: ['teddy-bear', 'book', 'lamp', 'ball', 'clock', 'cup', 'drum', 'hat', 'umbrella', 'shoe'], background: 'bg-classroom',
  },
];

export default games;
