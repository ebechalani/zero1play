import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'build-with-shapes', world: 'logic-lab', template: 'first-shapes-picture', ages: [3, 6], skills: ['shapes', 'spatial'],
    title: text('Build with shapes', 'Je construis avec des formes', 'لِنَبْنِ بِالْأَشْكَال'),
    resources: [],
  },
  {
    id: 'the-seven-pieces', world: 'logic-lab', template: 'tangram', ages: [6, 12], skills: ['spatial', 'puzzles'],
    title: text('The seven pieces', 'Les sept pièces', 'اَلْقِطَعُ السَّبْع'),
    resources: [],
  },
  {
    id: 'tangram-animals', world: 'creative-studio', template: 'tangram', level: 2, ages: [7, 12], skills: ['spatial', 'shapes'],
    title: text('Tangram animals', 'Les animaux du tangram', 'حَيَوَانَاتُ التَّانْغْرَام'),
    resources: [],
    preset: { themes: ['animals'] },
  },
];

export default games;
