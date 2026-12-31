import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'six-big-pieces', world: 'discovery-world', template: 'the-continents', ages: [6, 10], skills: ['continents'],
    title: text('The big pieces of the Earth', 'Les grands morceaux de la Terre', 'قِطَعُ الْأَرْضِ الْكَبِيرَة'),
    resources: [],
  },
  {
    id: 'around-the-mediterranean', world: 'discovery-world', template: 'find-the-country', ages: [7, 12], skills: ['countries'],
    title: text('Around our sea', 'Autour de notre mer', 'حَوْلَ بَحْرِنَا'),
    resources: [],
  },
  {
    id: 'countries-of-the-world', world: 'discovery-world', template: 'find-the-country', ages: [8, 12], skills: ['countries'],
    title: text('Countries of the world', 'Les pays du monde', 'بُلْدَانُ الْعَالَم'),
    resources: [],
    preset: { region: 'world' },
  },
  {
    id: 'my-lebanon', world: 'discovery-world', template: 'regions-of-lebanon', ages: [7, 12], skills: ['countries'],
    title: text('My Lebanon', 'Mon Liban', 'لُبْنَانُ بَلَدِي'),
    resources: [],
  },
  {
    id: 'animals-at-home', world: 'discovery-world', template: 'where-do-they-live', ages: [5, 10], skills: ['animals-of-the-world'],
    title: text('Animals at home', 'Chacun chez soi', 'بُيُوتُ الْحَيَوَانَات'),
    // The turtle stays away: its picture could also be a tortoise, which does not live in the sea.
    resources: ['camel', 'lion', 'penguin', 'monkey', 'dolphin', 'fox', 'elephant', 'tiger', 'whale', 'giraffe', 'bear', 'octopus', 'zebra', 'parrot', 'owl', 'crab', 'fish'],
  },
  {
    id: 'wonders-of-the-world', world: 'discovery-world', template: 'famous-places', ages: [7, 12], skills: ['famous-places'],
    title: text('Wonders of the world', 'Merveilles du monde', 'عَجَائِبُ الْعَالَم'),
    resources: [],
  },
];

export default games;
