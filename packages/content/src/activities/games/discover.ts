import { text } from '../../text.ts';
import type { ActivitySeed } from '../seed.ts';

const games: ActivitySeed[] = [
  {
    id: 'a-morning-on-the-farm', world: 'science-valley', template: 'look-and-listen', ages: [3, 7], skills: ['living-things', 'animal-features'],
    title: text('A morning on the farm', 'Un matin à la ferme', 'صَبَاحٌ فِي الْمَزْرَعَة'),
    resources: ['cow', 'sheep', 'hen', 'horse', 'chick', 'duck', 'goat', 'rabbit', 'donkey', 'dog', 'cat', 'bee'], background: 'bg-farm',
  },
  {
    id: 'eight-planets', world: 'science-valley', template: 'the-solar-system', ages: [6, 12], skills: ['planets'],
    title: text('Eight planets and a star', 'Huit planètes et une étoile', 'ثَمَانِيَةُ كَوَاكِبَ وَنَجْم'),
    resources: [], background: 'bg-space',
  },
  {
    id: 'on-the-savanna', world: 'discovery-world', template: 'look-and-listen', ages: [5, 9], skills: ['animals-of-the-world'],
    title: text('Who lives in Africa?', 'Qui vit en Afrique ?', 'مَنْ يَعِيشُ فِي إِفْرِيقِيَا؟'),
    resources: ['lion', 'elephant', 'giraffe', 'zebra', 'monkey', 'crocodile', 'snake', 'butterfly', 'parrot', 'bee', 'frog', 'camel'], background: 'bg-jungle',
  },
  {
    id: 'music-from-everywhere', world: 'discovery-world', template: 'music-of-the-world', ages: [5, 12], skills: ['countries'],
    title: text('Music from everywhere', 'De la musique de partout', 'مُوسِيقَى مِنْ كُلِّ مَكَان'),
    resources: [], background: 'bg-desert',
  },
  {
    id: 'colours-with-funny-names', world: 'creative-studio', template: 'rare-colours', ages: [7, 12], skills: ['colours'],
    title: text('Colours with funny names', 'Des couleurs aux drôles de noms', 'أَلْوَانٌ بِأَسْمَاءٍ غَرِيبَة'),
    resources: [], background: 'bg-studio',
  },
  {
    id: 'my-picture-book', world: 'letter-forest', template: 'picture-dictionary', ages: [4, 8], skills: ['listening-vocabulary', 'reading-words'],
    title: text('My picture book', 'Mon imagier', 'كِتَابِي الْمُصَوَّر'),
    resources: ['apple', 'cat', 'sun', 'house', 'fish', 'flower', 'car', 'moon', 'tree', 'ball', 'boat', 'bread', 'key', 'hat', 'star', 'umbrella'], background: 'bg-forest',
  },
];

export default games;
