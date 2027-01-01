import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'magic-squares', world: 'creative-studio', template: 'paint-the-squares', ages: [3, 6], skills: ['colours', 'drawing'],
    title: text('Magic squares', 'Les cases magiques', 'مُرَبَّعَاتٌ سِحْرِيَّة'),
    resources: [],
  },
  {
    id: 'paint-the-same', world: 'creative-studio', template: 'copy-the-pattern', ages: [4, 9], skills: ['drawing', 'observation'],
    title: text('Paint the same', 'Peins la même chose', 'لِنَرْسُمِ الشَّيْءَ نَفْسَه'),
    resources: [],
  },
  {
    id: 'the-mosaic', world: 'creative-studio', template: 'lay-the-mosaic', ages: [4, 9], skills: ['shapes', 'observation'],
    title: text('The mosaic', 'La mosaïque', 'اَلْفُسَيْفِسَاء'),
    resources: [],
  },
  {
    id: 'in-the-mirror', world: 'creative-studio', template: 'mirror-the-pattern', ages: [6, 11], skills: ['symmetry'],
    title: text('In the mirror', 'Dans le miroir', 'فِي الْمِرْآة'),
    resources: [],
  },
  {
    id: 'pixel-pictures', world: 'logic-lab', template: 'copy-the-pattern', level: 2, ages: [6, 11], skills: ['observation', 'spatial'],
    title: text('Pictures made of squares', 'Des images en petits carrés', 'صُوَرٌ مِنْ مُرَبَّعَات'),
    resources: [],
    // Larger than in "Paint the same" from the first level on.
    preset: { motifs: 'pictures', levels: { 1: { size: 'medium', colours: 3 }, 2: { size: 'large', colours: 3 }, 3: { size: 'large', colours: 4 } } },
  },
];

export default games;
