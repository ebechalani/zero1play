import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'my-first-painting', world: 'creative-studio', template: 'free-painting', ages: [3, 6], skills: ['drawing', 'colours'],
    title: text('My first painting', 'Ma première peinture', 'لَوْحَتِي الْأُولَى'),
    resources: ['sun', 'flower', 'butterfly', 'cat', 'house', 'tree', 'fish', 'balloon', 'star', 'car', 'bg-valley', 'bg-beach', 'bg-underwater'],
    background: 'bg-studio',
  },
  {
    id: 'colour-me', world: 'creative-studio', template: 'colour-the-picture', ages: [3, 8], skills: ['colours', 'drawing'],
    title: text('Colour me!', 'Colorie-moi !', 'لَوِّنُونِي!'),
    resources: [], background: 'bg-studio',
  },
  {
    id: 'the-magic-mirror', world: 'creative-studio', template: 'mirror-painting', ages: [4, 10], skills: ['symmetry', 'drawing'],
    title: text('The magic mirror', 'Le miroir magique', 'اَلْمِرْآةُ السِّحْرِيَّة'),
    resources: [], background: 'bg-kingdom',
  },
  {
    id: 'turning-wheels', world: 'creative-studio', template: 'wheel-drawing', ages: [6, 12], skills: ['drawing', 'spatial'],
    title: text('Turning wheels', 'Les roues qui tournent', 'عَجَلَاتٌ تَدُور'),
    resources: [], background: 'bg-factory',
  },
  {
    // Painted on a white sheet or right into the classroom.
    id: 'a-picture-for-my-class', world: 'creative-studio', template: 'free-painting', ages: [4, 10], skills: ['drawing', 'colours'],
    title: text('A picture for my class', 'Un dessin pour ma classe', 'لَوْحَةٌ لِصَفِّي'),
    resources: ['pencil', 'book', 'backpack', 'globe', 'scissors', 'crayons', 'ruler', 'desk-bell', 'teddy-bear', 'apple', 'clock', 'ball', 'bg-classroom', 'bg-city'],
    background: 'bg-classroom',
  },
];

export default games;
