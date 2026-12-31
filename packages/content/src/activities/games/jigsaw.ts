import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'first-puzzles', world: 'logic-lab', template: 'jigsaw-picture', ages: [3, 6], skills: ['puzzles', 'observation'],
    title: text('First puzzles', 'Mes premiers puzzles', 'أُولَى الْأَحَاجِي'),
    resources: ['cow', 'lion', 'cat', 'elephant', 'owl', 'turtle', 'penguin', 'rabbit', 'butterfly', 'strawberry', 'pineapple', 'watermelon'],
    preset: { levels: { 1: { from: 4, to: 6 }, 2: { from: 6, to: 9, guide: 'picture' }, 3: { rounds: 3, from: 9, to: 12, guide: 'lines' } } },
  },
  {
    id: 'puzzles-around-the-world', world: 'logic-lab', template: 'jigsaw-picture', ages: [5, 10], skills: ['puzzles', 'observation'],
    title: text('Puzzles around the world', 'Puzzles du monde entier', 'أَحَاجٍ مِنْ حَوْلِ الْعَالَم'),
    resources: ['bg-farm', 'bg-beach', 'bg-jungle', 'bg-desert', 'bg-city', 'bg-winter', 'bg-valley', 'bg-underwater'],
    background: 'bg-lab',
  },
  {
    id: 'slide-the-picture', world: 'logic-lab', template: 'sliding-puzzle', ages: [7, 12], skills: ['puzzles', 'planning'],
    title: text('Slide the picture', 'L’image qui glisse', 'لِنُحَرِّكْ مُرَبَّعَاتِ الصُّورَة'),
    resources: ['bg-dinosaur', 'bg-city', 'bg-farm', 'bg-winter', 'bg-factory', 'bg-beach', 'bg-kingdom', 'lion', 'owl', 'fish'],
  },
  {
    id: 'beautiful-places', world: 'creative-studio', template: 'jigsaw-picture', level: 2, ages: [5, 11], skills: ['puzzles', 'observation'],
    title: text('Beautiful places', 'De beaux endroits', 'أَمَاكِنُ جَمِيلَة'),
    resources: ['bg-easter', 'bg-kingdom', 'bg-studio', 'bg-forest', 'bg-underwater', 'bg-valley', 'bg-winter', 'bg-dinosaur'],
  },
];

export default games;
